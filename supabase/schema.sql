-- Geolinn: how many players gave each answer to each prompt.
-- Players can read the counts and add one answer per device per prompt, nothing else.
-- Run this once in a Supabase project's SQL editor, then put the project URL and
-- publishable key in js/crowd.js.

create table public.answer_counts (
  prompt_id  text    not null,
  answer_key text    not null,
  n          integer not null default 0 check (n >= 0),
  primary key (prompt_id, answer_key)
);
comment on table public.answer_counts is 'Geolinn: number of players who gave each answer (normalised name key) to each prompt.';

alter table public.answer_counts enable row level security;

-- One row per device and prompt, so replays and repeat submissions don't count twice.
-- Kept in a schema the API does not expose.
create schema if not exists private;
revoke all on schema private from anon, authenticated;

create table private.submissions (
  device     uuid        not null,
  prompt_id  text        not null,
  answer_key text        not null,
  created_at timestamptz not null default now(),
  primary key (device, prompt_id)
);
alter table private.submissions enable row level security;
revoke all on private.submissions from anon, authenticated;

-- Record one answer. Returns true if it was counted, false if this device already answered this prompt.
create or replace function public.submit_answer(p_device uuid, p_prompt text, p_answer text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_device is null
     or p_prompt is null or p_prompt !~ '^[A-Za-z0-9-]{1,40}$'
     or p_answer is null or p_answer !~ '^[a-z0-9]{1,80}$' then
    raise exception 'invalid answer' using errcode = '22023';
  end if;

  insert into private.submissions (device, prompt_id, answer_key)
  values (p_device, p_prompt, p_answer)
  on conflict do nothing;
  if not found then
    return false;
  end if;

  insert into public.answer_counts as c (prompt_id, answer_key, n)
  values (p_prompt, p_answer, 1)
  on conflict (prompt_id, answer_key) do update set n = c.n + 1;
  return true;
end;
$$;

revoke all on function public.submit_answer(uuid, text, text) from public;
grant execute on function public.submit_answer(uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Problem reports (emailed through Resend) and daily leaderboards.
-- Run once. Then, in the SQL editor (never in this file):
--   select vault.create_secret('<Resend API key>', 'geolinn_resend_key');
--   insert into private.settings (name, value) values
--     ('report_to', '<address reports go to>'),
--     ('report_from', 'Geolinn Reports <reports@your-verified-domain>');
-- ---------------------------------------------------------------------------
create extension if not exists pg_net with schema extensions;

create table if not exists private.settings (
  name  text primary key,
  value text not null
);
alter table private.settings enable row level security;
revoke all on private.settings from anon, authenticated;

create table if not exists private.reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  device      uuid        not null,
  prompt_id   text,
  prompt_text text,
  answer      text,
  reason      text        not null,
  note        text,
  context     text,
  emailed     boolean     not null default false
);
create index if not exists reports_device_time on private.reports (device, created_at desc);
create index if not exists reports_time on private.reports (created_at desc);
alter table private.reports enable row level security;
revoke all on private.reports from anon, authenticated;

-- Stores a report and emails it. At most 10 reports an hour from one device,
-- and 300 emails a day in all (reports past that are still stored).
create or replace function public.submit_report(
  p_device uuid, p_prompt text, p_prompt_text text, p_answer text, p_reason text, p_note text, p_context text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent int;
  v_today  int;
  v_key    text;
  v_to     text;
  v_from   text;
  v_reason text;
  v_body   text;
  v_subject text;
begin
  if p_device is null
     or p_reason is null or p_reason not in ('wrong-accepted', 'right-rejected', 'wrong-info', 'other')
     or (p_prompt is not null and p_prompt !~ '^[A-Za-z0-9-]{1,40}$')
     or length(coalesce(p_prompt_text, '')) > 200
     or length(coalesce(p_answer, '')) > 120
     or length(coalesce(p_note, '')) > 1000
     or length(coalesce(p_context, '')) > 300 then
    raise exception 'invalid report' using errcode = '22023';
  end if;
  select count(*) into v_recent from private.reports
  where device = p_device and created_at > now() - interval '1 hour';
  if v_recent >= 10 then
    return false;
  end if;
  select count(*) into v_today from private.reports
  where emailed and created_at > now() - interval '1 day';
  insert into private.reports (device, prompt_id, prompt_text, answer, reason, note, context)
  values (p_device, p_prompt, p_prompt_text, p_answer, p_reason, nullif(trim(p_note), ''), p_context);
  if v_today >= 300 then
    return true;
  end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'geolinn_resend_key';
  select value into v_to from private.settings where name = 'report_to';
  select value into v_from from private.settings where name = 'report_from';
  if v_key is null or v_to is null or v_from is null then
    return true;
  end if;
  v_reason := case p_reason
    when 'wrong-accepted' then 'A wrong answer was accepted'
    when 'right-rejected' then 'A right answer was rejected'
    when 'wrong-info' then 'Wrong information'
    else 'Other' end;
  v_subject := regexp_replace(left('Geolinn report: ' || v_reason || ' · ' || coalesce(p_prompt_text, ''), 150), '[\r\n]+', ' ', 'g');
  v_body := 'Reason: ' || v_reason || E'\n'
    || 'Prompt: ' || coalesce(p_prompt_text, '-') || ' (' || coalesce(p_prompt, '-') || E')\n'
    || 'Answer: ' || coalesce(p_answer, '-') || E'\n'
    || 'Where: ' || coalesce(p_context, '-') || E'\n\n'
    || 'Note:' || E'\n' || coalesce(nullif(trim(p_note), ''), '(none)') || E'\n\n'
    || 'Device: ' || p_device::text || E'\n';
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', v_from, 'to', jsonb_build_array(v_to), 'subject', v_subject, 'text', v_body)
  );
  update private.reports set emailed = true
  where id = (select max(id) from private.reports where device = p_device);
  return true;
end;
$$;
revoke all on function public.submit_report(uuid, text, text, text, text, text, text) from public;
grant execute on function public.submit_report(uuid, text, text, text, text, text, text) to anon, authenticated;

-- Daily leaderboards: one score per device per day per mode. Names are two
-- words from fixed lists (and an optional number), so nobody can type anything rude.
create table if not exists private.daily_scores (
  mode       text        not null check (mode in ('daily', 'history')),
  day        int         not null,
  device     uuid        not null,
  score      int         not null check (score between 0 and 1050),
  name       text        not null,
  created_at timestamptz not null default now(),
  primary key (mode, day, device)
);
create index if not exists daily_scores_rank on private.daily_scores (mode, day, score desc);
alter table private.daily_scores enable row level security;
revoke all on private.daily_scores from anon, authenticated;

create or replace function private.valid_explorer_name(p_name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_name ~ '^[A-Z][a-z]+ [A-Z][a-z]+( [0-9]{1,2})?$'
    and split_part(p_name, ' ', 1) = any (array[
      'Bold','Brave','Curious','Daring','Dusty','Eager','Fearless','Gallant','Hardy','Intrepid',
      'Jolly','Keen','Lucky','Merry','Nimble','Plucky','Quiet','Rugged','Steady','Swift',
      'Trusty','Valiant','Wandering','Wily','Wise','Restless','Sunburnt','Weathered','Windswept','Starlit',
      'Northern','Southern','Eastern','Western','Roving','Hidden','Wild','Golden','Silver','Misty'])
    and split_part(p_name, ' ', 2) = any (array[
      'Albatross','Cartographer','Compass','Condor','Drifter','Explorer','Falcon','Navigator','Nomad','Pathfinder',
      'Pilgrim','Pioneer','Ranger','Rover','Sailor','Scout','Seafarer','Surveyor','Trailblazer','Traveller',
      'Trekker','Voyager','Wanderer','Wayfarer','Yak','Ibex','Heron','Otter','Fox','Lynx',
      'Marmot','Puffin','Camel','Tortoise','Gecko','Osprey','Kestrel','Badger','Mapmaker','Lantern'])
$$;

create or replace function public.rename_explorer(p_device uuid, p_name text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_device is null or not private.valid_explorer_name(p_name) then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  update private.daily_scores set name = p_name
  where device = p_device and day >= (current_date - date '2026-12-15');
  return true;
end;
$$;
revoke all on function public.rename_explorer(uuid, text) from public;
grant execute on function public.rename_explorer(uuid, text) to anon, authenticated;

-- Rejected guesses and Monday's UTC digest. Apply from here through COMMIT on
-- an existing Geolinn project. Uses the same Vault key and settings as reports.
begin;
create extension if not exists pg_cron;

create table if not exists private.rejected_guesses (
  prompt_id text not null,
  guess text not null,
  prompt_text text,
  sample text not null,
  n bigint not null default 1,
  first_seen timestamptz not null,
  last_seen timestamptz not null,
  primary key (prompt_id, guess)
);

-- Daily totals keep the exact previous seven UTC days available for the digest.
create table if not exists private.rejected_guess_days (
  day date not null,
  prompt_id text not null,
  guess text not null,
  n bigint not null default 1,
  primary key (day, prompt_id, guess),
  foreign key (prompt_id, guess) references private.rejected_guesses
);

-- Only timestamps are associated with a device. Expired entries are purged
-- every five minutes and are disregarded immediately by the rate check.
create table if not exists private.rejected_limits (
  device uuid primary key,
  attempts timestamptz[] not null,
  last_seen timestamptz not null
);
create index if not exists rejected_limits_seen on private.rejected_limits (last_seen);

alter table private.rejected_guesses enable row level security;
alter table private.rejected_guess_days enable row level security;
alter table private.rejected_limits enable row level security;
revoke all on private.rejected_guesses, private.rejected_guess_days, private.rejected_limits from public, anon, authenticated;

-- Keep in step with normalize() in js/text.js.
create or replace function private.normalize_rejected_guess(p_guess text)
returns text language plpgsql immutable strict
set search_path = ''
as $$
declare
  v_guess text := lower(p_guess);
begin
  v_guess := replace(replace(replace(replace(v_guess, 'ß', 'ss'), 'æ', 'ae'), 'œ', 'oe'), 'þ', 'th');
  v_guess := translate(v_guess, 'øłđðıħ', 'olddih');
  v_guess := regexp_replace(normalize(v_guess, NFD), U&'[\0300-\036F]', '', 'g');
  v_guess := replace(v_guess, '&', ' and ');
  v_guess := regexp_replace(v_guess, '[''’‘'||chr(96)||'ʻʼ´.]', '', 'g');
  v_guess := trim(regexp_replace(v_guess collate "C", '[^a-z0-9]+', ' ', 'g'));
  v_guess := regexp_replace(v_guess, '\mst\M', 'saint', 'g');
  v_guess := regexp_replace(v_guess, '\mste\M', 'sainte', 'g');
  v_guess := regexp_replace(v_guess, '\mmt\M', 'mount', 'g');
  v_guess := regexp_replace(v_guess, '\mft\M', 'fort', 'g');
  v_guess := regexp_replace(v_guess, '\mn\M', 'north', 'g');
  v_guess := regexp_replace(v_guess, '\ms\M', 'south', 'g');
  return rtrim(left(regexp_replace(v_guess, '^the ', ''), 60));
end;
$$;

create or replace function public.submit_rejected(
  p_device uuid, p_prompt text, p_guess text, p_prompt_text text default null
)
returns boolean language plpgsql security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_sample text := trim(left(regexp_replace(p_guess, '[[:cntrl:]]+', ' ', 'g'), 60));
  v_guess text := private.normalize_rejected_guess(v_sample);
  v_prompt_text text := nullif(trim(left(regexp_replace(p_prompt_text, '[[:cntrl:]]+', ' ', 'g'), 200)), '');
begin
  if p_device is null or p_prompt is null or p_prompt !~ '^[A-Za-z0-9-]{1,40}$'
     or length(coalesce(p_guess, '')) > 60 or length(coalesce(p_prompt_text, '')) > 200 then
    raise exception 'invalid rejected guess' using errcode = '22023';
  end if;
  if coalesce(v_guess, '') = '' then
    return false;
  end if;

  -- The upsert locks the device row, so simultaneous submissions share its limit.
  insert into private.rejected_limits as lim (device, attempts, last_seen)
  values (p_device, array[v_now], v_now)
  on conflict (device) do update set
    attempts = array(
      select t from unnest(lim.attempts || v_now) as a(t)
      where t > v_now - interval '1 hour' order by t
    ),
    last_seen = greatest(lim.last_seen, v_now)
  where cardinality(lim.attempts) < 60 or lim.attempts[1] <= v_now - interval '1 hour';
  if not found then
    return false;
  end if;

  insert into private.rejected_guesses as g (prompt_id, guess, prompt_text, sample, first_seen, last_seen)
  values (p_prompt, v_guess, v_prompt_text, v_sample, v_now, v_now)
  on conflict (prompt_id, guess) do update set
    n = g.n + 1,
    prompt_text = coalesce(g.prompt_text, excluded.prompt_text),
    first_seen = least(g.first_seen, excluded.first_seen),
    last_seen = greatest(g.last_seen, excluded.last_seen);

  insert into private.rejected_guess_days as d (day, prompt_id, guess)
  values ((v_now at time zone 'UTC')::date, p_prompt, v_guess)
  on conflict (day, prompt_id, guess) do update set n = d.n + 1;
  return true;
end;
$$;
revoke all on function public.submit_rejected(uuid, text, text, text) from public;
grant execute on function public.submit_rejected(uuid, text, text, text) to anon, authenticated;

create or replace function private.email_rejected_digest()
returns bigint language plpgsql
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'UTC')::date;
  v_key text;
  v_to text;
  v_from text;
  v_body text;
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'geolinn_resend_key';
  select value into v_to from private.settings where name = 'report_to';
  select value into v_from from private.settings where name = 'report_from';
  if v_key is null or v_to is null or v_from is null then
    raise exception 'Geolinn digest needs the same Vault key and addresses as problem reports';
  end if;

  select string_agg(
    format('%s | %s | %s', g.n, coalesce(r.prompt_text, g.prompt_id), r.sample),
    E'\n' order by g.n desc, g.prompt_id, g.guess
  ) into v_body
  from (
    select prompt_id, guess, sum(n) as n
    from private.rejected_guess_days
    where day >= v_day - 7 and day < v_day
    group by prompt_id, guess
    order by n desc, prompt_id, guess
    limit 50
  ) g
  join private.rejected_guesses r using (prompt_id, guess);

  return net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_key,
      'Content-Type', 'application/json',
      'Idempotency-Key', 'geolinn-rejected-' || v_day::text
    ),
    body := jsonb_build_object(
      'from', v_from, 'to', jsonb_build_array(v_to),
      'subject', 'Geolinn weekly rejected guesses',
      'text', format('Seven UTC days through %s%s%s', v_day - 1, E'\n\n',
        coalesce('Count | Prompt | Guess' || E'\n' || v_body, 'No rejected guesses recorded.'))
    )
  );
end;
$$;
revoke all on function private.email_rejected_digest() from public, anon, authenticated;

-- pg_cron uses UTC on Supabase. These named jobs can be applied again safely.
select cron.schedule('geolinn-rejected-weekly', '0 0 * * 1', 'select private.email_rejected_digest()');
select cron.schedule('geolinn-rejected-rate-cleanup', '*/5 * * * *',
  $$delete from private.rejected_limits where last_seen <= now() - interval '1 hour'$$);

-- Counts for up to 10 prompts in one call: { "prompt-id": [["answerkey", n], ...], ... }, most common first.
create or replace function public.answer_counts_for(p_prompts text[])
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.id, coalesce(c.rows, '[]'::json)), '{}'::jsonb)
    || '{"__rejected":true}'::jsonb
  from (select distinct unnest(p_prompts[1:10]) as id) p
  left join lateral (
    select json_agg(json_build_array(t.answer_key, t.n) order by t.n desc) as rows
    from (
      select a.answer_key, a.n
      from public.answer_counts a
      where a.prompt_id = p.id
      order by a.n desc
      limit 3000
    ) t
  ) c on true
  where p.id ~ '^[A-Za-z0-9-]{1,40}$';
$$;

revoke all on function public.answer_counts_for(text[]) from public;
grant execute on function public.answer_counts_for(text[]) to anon, authenticated;
drop policy if exists "Anyone can read answer counts" on public.answer_counts;
revoke all on public.answer_counts from public, anon, authenticated;

commit;

-- Themed leaderboard. Apply from here through COMMIT on an existing project.
begin;
alter table private.daily_scores drop constraint if exists daily_scores_mode_check;
alter table private.daily_scores add constraint daily_scores_mode_check
  check (mode in ('daily', 'history', 'themed'));

create or replace function public.day_board(p_mode text, p_day int, p_device uuid default null)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select name, score, device, created_at from private.daily_scores where mode = p_mode and day = p_day
  ),
  me as (select score from s where device = p_device),
  board as (select json_build_object(
    'players', (select count(*) from s),
    'top', coalesce((select json_agg(json_build_object('name', t.name, 'score', t.score, 'me', t.device = p_device))
                     from (select * from s order by score desc, created_at asc limit 10) t), '[]'::json),
    'mine', (select json_build_object(
               'score', me.score,
               'rank', 1 + (select count(*) from s where s.score > me.score),
               'beaten', (select count(*) from s where s.score < me.score))
             from me)
  ) as payload)
  select case when p_mode = 'themed'
    then (payload::jsonb || '{"themed_ready":true}'::jsonb)::json
    else payload end
  from board
$$;
revoke all on function public.day_board(text, int, uuid) from public;
grant execute on function public.day_board(text, int, uuid) to anon, authenticated;

-- The first score of the day counts. Days are numbered from 2026-12-15 (day 1).
create or replace function public.submit_score(p_mode text, p_day int, p_device uuid, p_score int, p_name text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today int := (current_date - date '2026-12-15') + 1;
begin
  if p_device is null or p_mode not in ('daily', 'history', 'themed')
     or (p_mode = 'themed' and p_day < 7) -- Themed launch: 2026-12-21
     or p_score is null or p_score < 0 or p_score > 1050
     or p_day is null or p_day < v_today - 1 or p_day > v_today + 1
     or not private.valid_explorer_name(p_name) then
    raise exception 'invalid score' using errcode = '22023';
  end if;
  insert into private.daily_scores (mode, day, device, score, name)
  values (p_mode, p_day, p_device, p_score, p_name)
  on conflict do nothing;
  return public.day_board(p_mode, p_day, p_device);
end;
$$;
revoke all on function public.submit_score(text, int, uuid, int, text) from public;
grant execute on function public.submit_score(text, int, uuid, int, text) to anon, authenticated;

commit;

-- Sync codes: one player's progress shared between their devices. Apply from
-- here through COMMIT on an existing project.
-- There is no account, email or name. A device makes a random 12-character
-- code (60 random bits); the database keeps only its SHA-256 hash and the saved
-- progress (the format is in js/sync-merge.js). Anyone who has a code can read
-- and update its progress, so the game tells players to keep it private.
-- Clients reach the table only through the three functions below.
begin;

create table if not exists private.sync_progress (
  code_hash  text        primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  state      jsonb       not null check (jsonb_typeof(state) = 'object'),
  version    integer     not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table private.sync_progress is 'Geolinn: saved progress per sync code (SHA-256 of the code, never the code itself).';
alter table private.sync_progress enable row level security;
revoke all on private.sync_progress from public, anon, authenticated;

-- New codes made per hour, across all devices, so nobody can fill the database.
create table if not exists private.sync_new_codes (
  hour timestamptz primary key,
  n    integer     not null default 0
);
alter table private.sync_new_codes enable row level security;
revoke all on private.sync_new_codes from public, anon, authenticated;

-- The hash of a well-formed code (12 characters, no I, L, O or U), else null.
create or replace function private.sync_hash(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_code ~ '^[0-9A-HJKMNP-TV-Z]{12}$'
    then encode(sha256(convert_to(p_code, 'UTF8')), 'hex') end
$$;
revoke all on function private.sync_hash(text) from public, anon, authenticated;

-- The progress saved under a code, { state, version }, or null if there is none.
create or replace function public.load_progress(p_code text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('state', state, 'version', version)
  from private.sync_progress
  where code_hash = private.sync_hash(p_code)
$$;
revoke all on function public.load_progress(text) from public;
grant execute on function public.load_progress(text) to anon, authenticated;

-- Save progress. p_version 0 makes a new code; otherwise it must match the saved
-- version, so two devices saving at once can't overwrite each other: the second
-- gets null back, loads the newer copy, merges and tries again.
create or replace function public.save_progress(p_code text, p_state jsonb, p_version int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.sync_hash(p_code);
  v_hour timestamptz := date_trunc('hour', now());
  v_count int;
  v_new int;
begin
  if v_hash is null or p_state is null or jsonb_typeof(p_state) <> 'object'
     or pg_column_size(p_state) > 1000000 or p_version is null or p_version < 0 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  if p_version = 0 then
    insert into private.sync_new_codes as c (hour, n) values (v_hour, 1)
    on conflict (hour) do update set n = c.n + 1
    returning n into v_count;
    if v_count > 500 then
      raise exception 'too many new sync codes this hour' using errcode = '54000';
    end if;
    delete from private.sync_new_codes where hour < v_hour - interval '1 day';
    insert into private.sync_progress (code_hash, state) values (v_hash, p_state)
    on conflict (code_hash) do nothing
    returning version into v_new;
  else
    update private.sync_progress
    set state = p_state, version = version + 1, updated_at = now()
    where code_hash = v_hash and version = p_version
    returning version into v_new;
  end if;
  return v_new;
end;
$$;
revoke all on function public.save_progress(text, jsonb, int) from public;
grant execute on function public.save_progress(text, jsonb, int) to anon, authenticated;

-- "Delete my data": remove everything saved under a code. True if something was deleted.
create or replace function public.delete_progress(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.sync_progress where code_hash = private.sync_hash(p_code);
  return found;
end;
$$;
revoke all on function public.delete_progress(text) from public;
grant execute on function public.delete_progress(text) to anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Storage limits: keep the database inside the free plan's 500 MB.
-- Every night, rows the game no longer needs are removed. Answer totals
-- (public.answer_counts) and today's leaderboards are never touched.
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;
create extension if not exists pg_cron;

create or replace function private.trim_old_rows()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_today int := ((now() at time zone 'UTC')::date - date '2026-12-15') + 1;
  v_size bigint;
  v_key text;
  v_to text;
  v_from text;
begin
  -- These rows only stop one device counting the same prompt twice; the game
  -- itself remembers what it sent. The totals stay in public.answer_counts.
  delete from private.submissions where created_at < now() - interval '3 days';
  -- Leaderboards show today's scores; submit_score accepts only today and its neighbours.
  delete from private.daily_scores where day < v_today - 7;
  -- The weekly digest reads the previous seven days.
  delete from private.rejected_guess_days where day < (now() at time zone 'UTC')::date - 14;
  delete from private.rejected_guesses g
  where g.last_seen < now() - interval '60 days'
    and not exists (select 1 from private.rejected_guess_days d where d.prompt_id = g.prompt_id and d.guess = g.guess);
  delete from private.sync_new_codes where hour < now() - interval '1 day';
  begin
    delete from cron.job_run_details where end_time < now() - interval '7 days';
  exception when others then
    null; -- not every project lets this role trim the cron log
  end;

  -- Warn the maintainer once a day if the database passes 400 MB.
  v_size := pg_database_size(current_database());
  if v_size > 400 * 1024 * 1024 then
    select decrypted_secret into v_key from vault.decrypted_secrets where name = 'geolinn_resend_key';
    select value into v_to from private.settings where name = 'report_to';
    select value into v_from from private.settings where name = 'report_from';
    if v_key is not null and v_to is not null and v_from is not null then
      perform net.http_post(
        url := 'https://api.resend.com/emails',
        headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json',
          'Idempotency-Key', 'geolinn-storage-' || (now() at time zone 'UTC')::date::text),
        body := jsonb_build_object('from', v_from, 'to', jsonb_build_array(v_to),
          'subject', 'Geolinn database is ' || pg_size_pretty(v_size) || ' of 500 MB',
          'text', 'The Geolinn database is ' || pg_size_pretty(v_size) || '. The free Supabase plan allows 500 MB; '
            || 'past that the database turns read-only and the game stops saving answers and scores. '
            || 'Consider the Pro plan, or shorter retention in private.trim_old_rows().')
      );
    end if;
  end if;
end;
$$;
revoke all on function private.trim_old_rows() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'geolinn-trim-old-rows';
select cron.schedule('geolinn-trim-old-rows', '17 3 * * *', 'select private.trim_old_rows()');

-- Sync codes: cap the whole table at 150 MB so nobody can fill the database
-- with progress saves. Each code is still capped at 1 MB.
create or replace function public.save_progress(p_code text, p_state jsonb, p_version int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.sync_hash(p_code);
  v_hour timestamptz := date_trunc('hour', now());
  v_count int;
  v_new int;
begin
  if v_hash is null or p_state is null or jsonb_typeof(p_state) <> 'object'
     or pg_column_size(p_state) > 1000000 or p_version is null or p_version < 0 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  if pg_total_relation_size('private.sync_progress') > 150 * 1024 * 1024 then
    raise exception 'sync storage is full' using errcode = '53100';
  end if;
  if p_version = 0 then
    insert into private.sync_new_codes as c (hour, n) values (v_hour, 1)
    on conflict (hour) do update set n = c.n + 1
    returning n into v_count;
    if v_count > 500 then
      raise exception 'too many new sync codes this hour' using errcode = '54000';
    end if;
    delete from private.sync_new_codes where hour < v_hour - interval '1 day';
    insert into private.sync_progress (code_hash, state) values (v_hash, p_state)
    on conflict (code_hash) do nothing
    returning version into v_new;
  else
    update private.sync_progress
    set state = p_state, version = version + 1, updated_at = now()
    where code_hash = v_hash and version = p_version
    returning version into v_new;
  end if;
  return v_new;
end;
$$;
revoke all on function public.save_progress(text, jsonb, int) from public;
grant execute on function public.save_progress(text, jsonb, int) to anon, authenticated;

-- The weekly digest also reports the database size.
create or replace function private.email_rejected_digest()
returns bigint language plpgsql
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'UTC')::date;
  v_key text;
  v_to text;
  v_from text;
  v_body text;
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'geolinn_resend_key';
  select value into v_to from private.settings where name = 'report_to';
  select value into v_from from private.settings where name = 'report_from';
  if v_key is null or v_to is null or v_from is null then
    raise exception 'Geolinn digest needs the same Vault key and addresses as problem reports';
  end if;

  select string_agg(
    format('%s | %s | %s', g.n, coalesce(r.prompt_text, g.prompt_id), r.sample),
    E'\n' order by g.n desc, g.prompt_id, g.guess
  ) into v_body
  from (
    select prompt_id, guess, sum(n) as n
    from private.rejected_guess_days
    where day >= v_day - 7 and day < v_day
    group by prompt_id, guess
    order by n desc, prompt_id, guess
    limit 50
  ) g
  join private.rejected_guesses r using (prompt_id, guess);

  return net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_key,
      'Content-Type', 'application/json',
      'Idempotency-Key', 'geolinn-rejected-' || v_day::text
    ),
    body := jsonb_build_object(
      'from', v_from, 'to', jsonb_build_array(v_to),
      'subject', 'Geolinn weekly rejected guesses',
      'text', format('Seven UTC days through %s%s%s%s%s', v_day - 1, E'\n\n',
        coalesce('Count | Prompt | Guess' || E'\n' || v_body, 'No rejected guesses recorded.'),
        E'\n\n',
        'Database size: ' || pg_size_pretty(pg_database_size(current_database())) || ' of the free plan''s 500 MB.')
    )
  );
end;
$$;
revoke all on function private.email_rejected_digest() from public, anon, authenticated;
commit;

-- ---------------------------------------------------------------------------
-- Friend groups. A player makes a group, shares its six-character code, and
-- everyone in it sees each other's daily scores under nicknames they choose.
-- Members are leaderboard ids (the device id, or the sync code's board id),
-- never shown to anyone. Apply from here through COMMIT on an existing project.
-- ---------------------------------------------------------------------------
begin;

-- Nicknames and group names: the same rules as js/nickname.js, whose regular
-- expressions are copied here (tools/test-core.mjs checks they match).
create or replace function private.valid_label(p text, p_max int)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  part_re constant text := 'f+u+c+k+|f+v+c+k+|f+c+u+k+|p+h+u+c+k+|(?<!o)s+h+i+t+|(?<!s)c+u+n+t+|b+i+t+c+h+|b+i+a+t+c+h+|n+i+g+g+|f+a+g+g+o+t+|f+a+g+o+t+|w+h+o+r+e+|s+l+u+t+|p+o+r+n+|p+e+n+i+s+|v+a+g+i+n+a+|d+i+l+d+o+|j+i+z+z+|(?<!s)w+a+n+k+|t+w+a+t+|r+e+t+a+r+d+|h+i+t+l+e+r+|p+u+s+s+y+|a+s+s+h+o+l+e+|a+r+s+e+h+o+l+e+|d+i+c+k+h+e+a+d+|b+a+s+t+a+r+d+|b+o+l+l+o+c+k+|c+o+c+k+s+u+c+k+|b+l+o+w+j+o+b+|h+a+n+d+j+o+b+|b+o+o+b+|s+e+x+y+|k+k+k+|t+r+a+n+n+y+|i+n+c+e+s+t+|p+e+d+o+p+h+i+l+|p+a+e+d+o+p+h+i+l+|m+o+l+e+s+t+|k+i+l+l+y+o+u+r+s+e+l+f+|c+u+m+s+h+o+t+|j+e+r+k+o+f+f+|m+a+s+t+u+r+b+a+t+|o+r+g+a+s+m+|e+j+a+c+u+l+a+t+|t+e+s+t+i+c+l+e+|s+c+r+o+t+u+m+|x+x+x+|s+k+a+n+k+|t+e+r+r+o+r+i+s+t+|t+i+t+t+i+e+s+';
  word_re constant text := '^(?:a+s+s+|a+r+s+e+|a+n+a+l+|a+n+u+s+|c+u+m+|c+o+c+k+|d+i+c+k+|d+i+k+|f+a+g+|s+e+x+|t+i+t+|t+i+t+t+y+|r+a+p+e+|r+a+p+e+d+|r+a+p+i+n+g+|r+a+p+i+s+t+|f+k+|f+c+k+|s+t+f+u+|w+t+f+|k+y+s+|h+o+e+|p+i+s+s+|p+i+s+s+e+d+|s+p+i+c+|c+h+i+n+k+|g+o+o+k+|c+o+o+n+|d+y+k+e+|h+o+m+o+|p+a+k+i+|n+e+g+r+o+|t+a+r+d+|p+r+i+c+k+|k+n+o+b+|m+i+n+g+e+|t+h+o+t+|m+i+l+f+|b+o+n+e+r+|n+a+z+i+|h+o+r+n+y+|n+u+d+e+|s+l+a+g+|i+s+i+s+|j+i+h+a+d+|k+i+k+e+|b+e+a+n+e+r+|w+e+t+b+a+c+k+|a+d+m+i+n+|m+o+d+e+r+a+t+o+r+|g+e+o+l+i+n+n+)s*$';
  v text;
  letters text;
  w text;
begin
  if p is null or char_length(p) < 1 or char_length(p) > p_max
     or p <> btrim(p) or p ~ '^[._''-]' or p ~ '  ' then
    return false;
  end if;
  -- Letters of any alphabet, their accents and vowel signs, digits, and a few separators.
  if regexp_replace(p, '[ ._''-]', '', 'g')
     !~ '^([[:alpha:][:digit:]]|[\u0300-\u036f\u0590-\u05ff\u0600-\u06ff\u0900-\u0dff\u0e00-\u0e7f])+$' then
    return false;
  end if;
  -- Invisible or direction-changing characters, and pictures.
  if p ~ '[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\u2600-\u27bf\U0001f000-\U0001faff]' then
    return false;
  end if;
  foreach v in array array[
    regexp_replace(normalize(lower(p), NFKD), '[\u0300-\u036f]', '', 'g'),
    translate(regexp_replace(normalize(lower(p), NFKD), '[\u0300-\u036f]', '', 'g'), '0134578@$!', 'oieastbasi')
  ] loop
    letters := regexp_replace(v, '[^a-z]', '', 'g');
    if letters ~ part_re or letters ~ word_re then
      return false;
    end if;
    foreach w in array regexp_split_to_array(v, '[^a-z]+') loop
      if w <> '' and w ~ word_re then
        return false;
      end if;
    end loop;
  end loop;
  return true;
end;
$$;
revoke all on function private.valid_label(text, int) from public, anon, authenticated;

create table if not exists private.groups (
  code       text        primary key check (code ~ '^[A-HJ-KM-NP-Z2-9]{6}$'),
  name       text        not null,
  created_by uuid        not null,
  created_at timestamptz not null default now(),
  active_at  timestamptz not null default now()
);
create index if not exists groups_created_by on private.groups (created_by, created_at);
alter table private.groups enable row level security;
revoke all on private.groups from anon, authenticated;

create table if not exists private.group_members (
  code      text        not null references private.groups (code) on delete cascade,
  member    uuid        not null,
  nick      text        not null,
  joined_at timestamptz not null default now(),
  primary key (code, member)
);
create unique index if not exists group_members_nick on private.group_members (code, lower(nick));
create index if not exists group_members_member on private.group_members (member);
alter table private.group_members enable row level security;
revoke all on private.group_members from anon, authenticated;

-- Joins that named no group, to slow down anyone guessing codes.
create table if not exists private.group_misses (
  member uuid        not null,
  at     timestamptz not null default now()
);
create index if not exists group_misses_member on private.group_misses (member, at);
alter table private.group_misses enable row level security;
revoke all on private.group_misses from anon, authenticated;

-- A member's groups: [{ code, name, nick, members }].
create or replace function public.my_groups(p_member uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object(
    'code', g.code, 'name', g.name, 'nick', m.nick,
    'members', (select count(*) from private.group_members x where x.code = g.code)
  ) order by m.joined_at), '[]'::json)
  from private.group_members m join private.groups g on g.code = m.code
  where m.member = p_member
$$;
revoke all on function public.my_groups(uuid) from public;
grant execute on function public.my_groups(uuid) to anon, authenticated;

-- Make a group and join it. Returns { code, name } or { error }.
create or replace function public.create_group(p_member uuid, p_name text, p_nick text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
begin
  if p_member is null then
    return json_build_object('error', 'invalid');
  end if;
  if not private.valid_label(p_name, 24) then
    return json_build_object('error', 'name_invalid');
  end if;
  if not private.valid_label(p_nick, 16) then
    return json_build_object('error', 'nick_invalid');
  end if;
  if (select count(*) from private.group_members where member = p_member) >= 10 then
    return json_build_object('error', 'too_many_groups');
  end if;
  if (select count(*) from private.groups where created_by = p_member and created_at > now() - interval '1 day') >= 5 then
    return json_build_object('error', 'too_many_new');
  end if;
  loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % 31), 1);
    end loop;
    exit when not exists (select 1 from private.groups where code = v_code);
  end loop;
  insert into private.groups (code, name, created_by) values (v_code, p_name, p_member);
  insert into private.group_members (code, member, nick) values (v_code, p_member, p_nick);
  return json_build_object('code', v_code, 'name', p_name);
end;
$$;
revoke all on function public.create_group(uuid, text, text) from public;
grant execute on function public.create_group(uuid, text, text) to anon, authenticated;

-- Join a group by its code. Returns { code, name, members } or { error }.
create or replace function public.join_group(p_member uuid, p_code text, p_nick text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_name text;
begin
  if p_member is null then
    return json_build_object('error', 'invalid');
  end if;
  if (select count(*) from private.group_misses where member = p_member and at > now() - interval '1 hour') >= 20 then
    return json_build_object('error', 'too_many_tries');
  end if;
  select name into v_name from private.groups where code = v_code;
  if v_name is null then
    insert into private.group_misses (member) values (p_member);
    return json_build_object('error', 'no_group');
  end if;
  if exists (select 1 from private.group_members where code = v_code and member = p_member) then
    return json_build_object('code', v_code, 'name', v_name,
      'members', (select count(*) from private.group_members where code = v_code));
  end if;
  if not private.valid_label(p_nick, 16) then
    return json_build_object('error', 'nick_invalid');
  end if;
  if (select count(*) from private.group_members where member = p_member) >= 10 then
    return json_build_object('error', 'too_many_groups');
  end if;
  if (select count(*) from private.group_members where code = v_code) >= 50 then
    return json_build_object('error', 'group_full');
  end if;
  if exists (select 1 from private.group_members where code = v_code and lower(nick) = lower(p_nick)) then
    return json_build_object('error', 'nick_taken');
  end if;
  insert into private.group_members (code, member, nick) values (v_code, p_member, p_nick);
  return json_build_object('code', v_code, 'name', v_name,
    'members', (select count(*) from private.group_members where code = v_code));
end;
$$;
revoke all on function public.join_group(uuid, text, text) from public;
grant execute on function public.join_group(uuid, text, text) to anon, authenticated;

-- Change your nickname in a group. Returns { ok } or { error }.
create or replace function public.set_group_nick(p_member uuid, p_code text, p_nick text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.valid_label(p_nick, 16) then
    return json_build_object('error', 'nick_invalid');
  end if;
  if exists (select 1 from private.group_members
             where code = p_code and lower(nick) = lower(p_nick) and member <> p_member) then
    return json_build_object('error', 'nick_taken');
  end if;
  update private.group_members set nick = p_nick where code = p_code and member = p_member;
  return json_build_object('ok', found);
end;
$$;
revoke all on function public.set_group_nick(uuid, text, text) from public;
grant execute on function public.set_group_nick(uuid, text, text) to anon, authenticated;

-- Leave a group; the last one out deletes it.
create or replace function public.leave_group(p_member uuid, p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.group_members where code = p_code and member = p_member;
  delete from private.groups g where g.code = p_code
    and not exists (select 1 from private.group_members m where m.code = g.code);
  return json_build_object('ok', true);
end;
$$;
revoke all on function public.leave_group(uuid, text) from public;
grant execute on function public.leave_group(uuid, text) to anon, authenticated;

-- A day's scores in one group, for its members only:
-- { code, name, rows: [{ nick, score, me }] }, players first, best first.
create or replace function public.group_board(p_member uuid, p_code text, p_mode text, p_day int)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select g.name into v_name from private.groups g
  join private.group_members m on m.code = g.code and m.member = p_member
  where g.code = p_code;
  if v_name is null then
    return json_build_object('error', 'not_member');
  end if;
  update private.groups set active_at = now() where code = p_code and active_at < now() - interval '1 hour';
  return json_build_object('code', p_code, 'name', v_name, 'rows', (
    select coalesce(json_agg(json_build_object('nick', r.nick, 'score', r.score, 'me', r.member = p_member)
                    order by r.score desc nulls last, lower(r.nick)), '[]'::json)
    from (
      select m.nick, m.member, s.score
      from private.group_members m
      left join private.daily_scores s on s.device = m.member and s.mode = p_mode and s.day = p_day
      where m.code = p_code
    ) r
  ));
end;
$$;
revoke all on function public.group_board(uuid, text, text, int) from public;
grant execute on function public.group_board(uuid, text, text, int) to anon, authenticated;

-- Every night: forget missed codes after a day, and groups nobody has opened in 180 days.
create or replace function private.trim_groups()
returns void
language sql
set search_path = ''
as $$
  delete from private.group_misses where at < now() - interval '1 day';
  delete from private.groups where active_at < now() - interval '180 days';
$$;
revoke all on function private.trim_groups() from public, anon, authenticated;
select cron.unschedule('geolinn-trim-groups') where exists (select 1 from cron.job where jobname = 'geolinn-trim-groups');
select cron.schedule('geolinn-trim-groups', '23 3 * * *', 'select private.trim_groups()');

commit;

-- ---------------------------------------------------------------------------
-- "That should count!": a player claims a rejected answer; the maintainer gets
-- an email with a review link (<site_url>?review=<id>.<token>) and can accept
-- it, after which it counts for everyone. Earlier scores stay as they were.
-- Optional: insert into private.settings (name, value) values ('site_url', 'https://…/');
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;

create table if not exists private.claims (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  device      uuid        not null,
  prompt_id   text        not null,
  prompt_text text,
  guess       text        not null,
  answer_kind text,
  answer_key  text,
  answer_name text,
  answer_desc text,
  token       uuid        not null default gen_random_uuid(),
  status      text        not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  emailed     boolean     not null default false,
  reviewed_at timestamptz
);
create index if not exists claims_device_time on private.claims (device, created_at desc);
create index if not exists claims_answer on private.claims (prompt_id, answer_kind, answer_key);
alter table private.claims enable row level security;
revoke all on private.claims from anon, authenticated;

create table if not exists private.accepted_answers (
  prompt_id   text        not null,
  answer_kind text        not null,
  answer_key  text        not null,
  answer_name text,
  accepted_at timestamptz not null default now(),
  primary key (prompt_id, answer_kind, answer_key)
);
alter table private.accepted_answers enable row level security;
revoke all on private.accepted_answers from anon, authenticated;

-- 'sent', 'already' (sent before, or declined), 'accepted' (counts already) or
-- 'limit' (10 claims an hour from one device). At most 200 emails a day.
create or replace function public.claim_answer(
  p_device uuid, p_prompt text, p_prompt_text text, p_guess text,
  p_kind text, p_key text, p_name text, p_desc text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     bigint;
  v_token  uuid;
  v_key    text;
  v_to     text;
  v_from   text;
  v_site   text;
  v_body   text;
begin
  if p_device is null
     or p_prompt is null or p_prompt !~ '^[A-Za-z0-9-]{1,40}$'
     or p_guess is null or length(trim(p_guess)) = 0 or length(p_guess) > 60
     or length(coalesce(p_prompt_text, '')) > 200
     or (p_kind is not null and p_kind !~ '^[a-z]{2,20}$')
     or length(coalesce(p_key, '')) > 120
     or length(coalesce(p_name, '')) > 120
     or length(coalesce(p_desc, '')) > 200
     or ((p_kind is null) <> (p_key is null)) then
    raise exception 'invalid claim' using errcode = '22023';
  end if;
  if p_key is not null and exists (
    select 1 from private.accepted_answers
    where prompt_id = p_prompt and answer_kind = p_kind and answer_key = p_key
  ) then
    return 'accepted';
  end if;
  if exists (
    select 1 from private.claims
    where prompt_id = p_prompt
      and (case when p_key is null then answer_key is null and lower(guess) = lower(trim(p_guess))
                else answer_kind = p_kind and answer_key = p_key end)
  ) then
    return 'already';
  end if;
  if (select count(*) from private.claims where device = p_device and created_at > now() - interval '1 hour') >= 10 then
    return 'limit';
  end if;
  insert into private.claims (device, prompt_id, prompt_text, guess, answer_kind, answer_key, answer_name, answer_desc)
  values (p_device, p_prompt, p_prompt_text, trim(p_guess), p_kind, p_key, p_name, p_desc)
  returning id, token into v_id, v_token;
  if (select count(*) from private.claims where emailed and created_at > now() - interval '1 day') >= 200 then
    return 'sent';
  end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'geolinn_resend_key';
  select value into v_to from private.settings where name = 'report_to';
  select value into v_from from private.settings where name = 'report_from';
  select coalesce((select value from private.settings where name = 'site_url'), 'https://fansist.github.io/geolinn/') into v_site;
  if v_key is null or v_to is null or v_from is null then
    return 'sent';
  end if;
  v_body := 'A player says this answer should count.' || E'\n\n'
    || 'Question: ' || coalesce(p_prompt_text, '-') || ' (' || p_prompt || E')\n'
    || 'They typed: ' || trim(p_guess) || E'\n'
    || case when p_key is null
         then E'The game found nothing by that name, so it can''t be accepted with one click.\nIf it should count, ask for it to be added to the atlas.\n'
         else 'The game read it as: ' || coalesce(p_name, p_key) || coalesce(' (' || nullif(p_desc, '') || ')', '') || E'\n\n'
           || 'Accept or decline it here (once accepted, it counts for everyone from then on):' || E'\n'
           || v_site || '?review=' || v_id || '.' || v_token || E'\n'
       end;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', v_from, 'to', jsonb_build_array(v_to),
      'subject', regexp_replace(left('Geolinn: should "' || trim(p_guess) || '" count for "' || coalesce(p_prompt_text, p_prompt) || '"?', 150), '[\r\n]+', ' ', 'g'),
      'text', v_body)
  );
  update private.claims set emailed = true where id = v_id;
  return 'sent';
end;
$$;
revoke all on function public.claim_answer(uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.claim_answer(uuid, text, text, text, text, text, text, text) to anon, authenticated;

-- What a review link points at, or null when the link is wrong.
create or replace function public.claim_details(p_id bigint, p_token uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('prompt', c.prompt_id, 'promptText', c.prompt_text, 'guess', c.guess,
    'kind', c.answer_kind, 'key', c.answer_key, 'name', c.answer_name, 'desc', c.answer_desc,
    'status', case when exists (select 1 from private.accepted_answers a where a.prompt_id = c.prompt_id
                                and a.answer_kind = c.answer_kind and a.answer_key = c.answer_key)
                   then 'accepted' else c.status end)
  from private.claims c
  where c.id = p_id and c.token = p_token;
$$;
revoke all on function public.claim_details(bigint, uuid) from public;
grant execute on function public.claim_details(bigint, uuid) to anon, authenticated;

-- Accept or decline a claim from its review link: 'accepted', 'declined' or 'invalid'.
-- Other claims for the same answer to the same question follow it.
create or replace function public.review_claim(p_id bigint, p_token uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c private.claims;
begin
  select * into c from private.claims where id = p_id and token = p_token;
  if not found or c.answer_key is null or p_accept is null then
    return 'invalid';
  end if;
  if p_accept then
    insert into private.accepted_answers (prompt_id, answer_kind, answer_key, answer_name)
    values (c.prompt_id, c.answer_kind, c.answer_key, c.answer_name)
    on conflict do nothing;
  else
    delete from private.accepted_answers
    where prompt_id = c.prompt_id and answer_kind = c.answer_kind and answer_key = c.answer_key;
  end if;
  update private.claims
  set status = case when p_accept then 'accepted' else 'declined' end, reviewed_at = now()
  where prompt_id = c.prompt_id and answer_kind = c.answer_kind and answer_key = c.answer_key;
  return case when p_accept then 'accepted' else 'declined' end;
end;
$$;
revoke all on function public.review_claim(bigint, uuid, boolean) from public;
grant execute on function public.review_claim(bigint, uuid, boolean) to anon, authenticated;

-- Answer counts now also carry the answers accepted by hand ("kind|key").
create or replace function public.answer_counts_for(p_prompts text[])
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.id, coalesce(c.rows, '[]'::json)), '{}'::jsonb)
    || '{"__rejected":true}'::jsonb
    || jsonb_build_object('__accepted', coalesce((
      select jsonb_object_agg(x.prompt_id, x.keys)
      from (
        select a.prompt_id, jsonb_agg(a.answer_kind || '|' || a.answer_key) as keys
        from private.accepted_answers a
        where a.prompt_id = any (p_prompts[1:10])
        group by a.prompt_id
      ) x
    ), '{}'::jsonb))
  from (select distinct unnest(p_prompts[1:10]) as id) p
  left join lateral (
    select json_agg(json_build_array(t.answer_key, t.n) order by t.n desc) as rows
    from (
      select a.answer_key, a.n
      from public.answer_counts a
      where a.prompt_id = p.id
      order by a.n desc
      limit 3000
    ) t
  ) c on true
  where p.id ~ '^[A-Za-z0-9-]{1,40}$';
$$;
revoke all on function public.answer_counts_for(text[]) from public;
grant execute on function public.answer_counts_for(text[]) to anon, authenticated;

-- Reviewed claims are kept for a year; accepted answers for good.
create or replace function private.trim_claims()
returns void
language sql
set search_path = ''
as $$
  delete from private.claims where status <> 'pending' and reviewed_at < now() - interval '365 days';
  delete from private.claims where status = 'pending' and created_at < now() - interval '365 days';
$$;
revoke all on function private.trim_claims() from public, anon, authenticated;
select cron.unschedule('geolinn-trim-claims') where exists (select 1 from cron.job where jobname = 'geolinn-trim-claims');
select cron.schedule('geolinn-trim-claims', '29 3 * * *', 'select private.trim_claims()');

commit;

-- ---------------------------------------------------------------------------
-- The Outline daily's leaderboard ('outline', from 2026-12-21), and room for the
-- summit: from 2026-12-23 a daily's last question counts double, so a day can
-- reach 6 × 150 + 300 = 1,200. An Outline daily scores at most 7 × 100.
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;
alter table private.daily_scores drop constraint if exists daily_scores_mode_check;
alter table private.daily_scores add constraint daily_scores_mode_check
  check (mode in ('daily', 'history', 'themed', 'outline'));

create or replace function public.submit_score(p_mode text, p_day int, p_device uuid, p_score int, p_name text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today int := (current_date - date '2026-12-15') + 1;
  v_max   int := case when p_mode = 'outline' then 700 when p_day >= 9 then 1200 else 1050 end;
begin
  if p_device is null or p_mode not in ('daily', 'history', 'themed', 'outline')
     or (p_mode in ('themed', 'outline') and p_day < 7) -- launched 2026-12-21
     or p_score is null or p_score < 0 or p_score > v_max
     or p_day is null or p_day < v_today - 1 or p_day > v_today + 1
     or not private.valid_explorer_name(p_name) then
    raise exception 'invalid score' using errcode = '22023';
  end if;
  insert into private.daily_scores (mode, day, device, score, name)
  values (p_mode, p_day, p_device, p_score, p_name)
  on conflict do nothing;
  return public.day_board(p_mode, p_day, p_device);
end;
$$;
revoke all on function public.submit_score(text, int, uuid, int, text) from public;
grant execute on function public.submit_score(text, int, uuid, int, text) to anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Weekly group totals and goals, and public explorer profiles.
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;

-- A week of a group's expedition scores (daily, history and themed; not the
-- Outline daily): each member's points from p_from to p_to (at most 7 days).
-- The goal is 1,000 points (10,000 km) a member; reaching it is remembered.
create table if not exists private.group_goals (
  code       text        not null references private.groups (code) on delete cascade,
  week_from  int         not null,
  reached_at timestamptz not null default now(),
  primary key (code, week_from)
);
alter table private.group_goals enable row level security;
revoke all on private.group_goals from anon, authenticated;

create or replace function public.group_week(p_member uuid, p_code text, p_from int, p_to int)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name    text;
  v_members int;
  v_total   bigint;
  v_goal    int;
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 6 then
    return json_build_object('error', 'bad_week');
  end if;
  select g.name into v_name from private.groups g
  join private.group_members m on m.code = g.code and m.member = p_member
  where g.code = p_code;
  if v_name is null then
    return json_build_object('error', 'not_member');
  end if;
  select count(*) into v_members from private.group_members where code = p_code;
  v_goal := 1000 * v_members;
  select coalesce(sum(s.score), 0) into v_total
  from private.group_members m
  join private.daily_scores s on s.device = m.member and s.mode in ('daily', 'history', 'themed') and s.day between p_from and p_to
  where m.code = p_code;
  if v_total >= v_goal then
    insert into private.group_goals (code, week_from) values (p_code, p_from) on conflict do nothing;
  end if;
  return json_build_object('code', p_code, 'name', v_name, 'from', p_from, 'to', p_to,
    'total', v_total, 'goal', v_goal,
    'reached', exists (select 1 from private.group_goals where code = p_code and week_from = p_from),
    'goals', (select count(*) from private.group_goals where code = p_code),
    'rows', (
      select coalesce(json_agg(json_build_object('nick', r.nick, 'me', r.member = p_member, 'total', r.total)
                      order by r.total desc, lower(r.nick)), '[]'::json)
      from (
        select m.nick, m.member, coalesce(sum(s.score), 0) as total
        from private.group_members m
        left join private.daily_scores s on s.device = m.member and s.mode in ('daily', 'history', 'themed') and s.day between p_from and p_to
        where m.code = p_code
        group by m.nick, m.member
      ) r));
end;
$$;
revoke all on function public.group_week(uuid, text, int, int) from public;
grant execute on function public.group_week(uuid, text, int, int) to anon, authenticated;

-- Public explorer profiles: nothing is public until a player publishes one.
create table if not exists private.profiles (
  code       text        primary key check (code ~ '^[A-HJ-KM-NP-Z2-9]{8}$'),
  member     uuid        not null unique,
  nick       text        not null,
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 8192),
  updated_at timestamptz not null default now()
);
alter table private.profiles enable row level security;
revoke all on private.profiles from anon, authenticated;

-- Publish or update this player's profile. Returns { code } or { error }.
create or replace function public.publish_profile(p_member uuid, p_nick text, p_data jsonb)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code     text;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes    bytea;
begin
  if p_member is null or not private.valid_label(p_nick, 16) then
    return json_build_object('error', 'nick');
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) >= 8192 then
    return json_build_object('error', 'too_big');
  end if;
  select code into v_code from private.profiles where member = p_member;
  if v_code is not null then
    update private.profiles set nick = p_nick, data = p_data, updated_at = now() where member = p_member;
    return json_build_object('code', v_code);
  end if;
  if (select count(*) from private.profiles where updated_at > now() - interval '1 minute') > 60 then
    return json_build_object('error', 'busy');
  end if;
  loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % 31), 1);
    end loop;
    exit when not exists (select 1 from private.profiles where code = v_code);
  end loop;
  insert into private.profiles (code, member, nick, data) values (v_code, p_member, p_nick, p_data);
  return json_build_object('code', v_code);
end;
$$;
revoke all on function public.publish_profile(uuid, text, jsonb) from public;
grant execute on function public.publish_profile(uuid, text, jsonb) to anon, authenticated;

create or replace function public.view_profile(p_code text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('nick', nick, 'data', data, 'updated', updated_at)
  from private.profiles where code = upper(p_code) and p_code ~* '^[A-HJ-KM-NP-Z2-9]{8}$'
$$;
revoke all on function public.view_profile(text) from public;
grant execute on function public.view_profile(text) to anon, authenticated;

create or replace function public.unpublish_profile(p_member uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with d as (delete from private.profiles where member = p_member returning 1)
  select exists (select 1 from d)
$$;
revoke all on function public.unpublish_profile(uuid) from public;
grant execute on function public.unpublish_profile(uuid) to anon, authenticated;

-- Every night: profiles nobody has updated in a year, and goals of past weeks
-- older than a year, are removed.
create or replace function private.trim_profiles()
returns void
language sql
set search_path = ''
as $$
  delete from private.profiles where updated_at < now() - interval '365 days';
  delete from private.group_goals where reached_at < now() - interval '365 days';
$$;
revoke all on function private.trim_profiles() from public, anon, authenticated;
select cron.unschedule('geolinn-trim-profiles') where exists (select 1 from cron.job where jobname = 'geolinn-trim-profiles');
select cron.schedule('geolinn-trim-profiles', '41 3 * * *', 'select private.trim_profiles()');

commit;

-- ---------------------------------------------------------------------------
-- The Lost empires daily's leaderboard ('empires', from 2026-12-22). Like the
-- Outline daily, it scores at most 7 × 100.
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;
alter table private.daily_scores drop constraint if exists daily_scores_mode_check;
alter table private.daily_scores add constraint daily_scores_mode_check
  check (mode in ('daily', 'history', 'themed', 'outline', 'empires'));

create or replace function public.submit_score(p_mode text, p_day int, p_device uuid, p_score int, p_name text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today int := (current_date - date '2026-12-15') + 1;
  v_max   int := case when p_mode in ('outline', 'empires') then 700 when p_day >= 9 then 1200 else 1050 end;
begin
  if p_device is null or p_mode not in ('daily', 'history', 'themed', 'outline', 'empires')
     or (p_mode in ('themed', 'outline') and p_day < 7) -- launched 2026-12-21
     or (p_mode = 'empires' and p_day < 8) -- launched 2026-12-22
     or p_score is null or p_score < 0 or p_score > v_max
     or p_day is null or p_day < v_today - 1 or p_day > v_today + 1
     or not private.valid_explorer_name(p_name) then
    raise exception 'invalid score' using errcode = '22023';
  end if;
  insert into private.daily_scores (mode, day, device, score, name)
  values (p_mode, p_day, p_device, p_score, p_name)
  on conflict do nothing;
  return public.day_board(p_mode, p_day, p_device);
end;
$$;
revoke all on function public.submit_score(text, int, uuid, int, text) from public;
grant execute on function public.submit_score(text, int, uuid, int, text) to anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Usernames. A player picks one name, and it is used everywhere: daily
-- leaderboards, friend groups, challenge links and the public profile. It
-- belongs to the player's leaderboard id (the device id, or the sync code's
-- board id), so a sync code's devices share it. No two are alike, whatever the
-- capitals, accents, spaces or look-alike letters. Players can change theirs,
-- which frees the old one; the maintainer can take one down:
--   select private.remove_username('the name');
-- Scores and groups keep the made-up name or nickname they were saved with, and
-- show the username when they are read.
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;

-- The same rules as js/nickname.js, whose regular expressions are copied here
-- (tools/test-core.mjs checks they match). Now with rude words in all the
-- game's languages, because usernames are public.
create or replace function private.valid_label(p text, p_max int)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  part_re constant text := 'f+u+c+k+|f+v+c+k+|f+c+u+k+|p+h+u+c+k+|(?<!o)s+h+i+t+(?![ta])|s+h+i+t+a+s+s+|(?<!s)c+u+n+t+|b+i+t+c+h+|b+i+a+t+c+h+|n+i+g+g+|f+a+g+g+o+t+|f+a+g+o+t+|w+h+o+r+e+|s+l+u+t+|p+o+r+n+|p+e+n+i+s+|v+a+g+i+n+a+|d+i+l+d+o+|j+i+z+z+|(?<!s)w+a+n+k+|t+w+a+t+(?![te])|r+e+t+a+r+d+|h+i+t+l+e+r+|p+u+s+s+y+|a+s+s+h+o+l+e+|a+r+s+e+h+o+l+e+|d+i+c+k+h+e+a+d+|b+a+s+t+a+r+d+|b+o+l+l+o+c+k+|c+o+c+k+s+u+c+k+|b+l+o+w+j+o+b+|h+a+n+d+j+o+b+|b+o+o+b+|s+e+x+y+|k+k+k+|t+r+a+n+n+y+|(?<!r)i+n+c+e+s+t+|p+e+d+o+p+h+i+l+|p+a+e+d+o+p+h+i+l+|m+o+l+e+s+t+|k+i+l+l+y+o+u+r+s+e+l+f+|c+u+m+s+h+o+t+|j+e+r+k+o+f+f+|m+a+s+t+u+r+b+a+t+|o+r+g+a+s+m+|e+j+a+c+u+l+a+t+|t+e+s+t+i+c+l+e+|s+c+r+o+t+u+m+|x+x+x+|s+k+a+n+k+|t+e+r+r+o+r+i+s+t+|t+i+t+t+i+e+s+|h+e+n+t+a+i+|o+n+l+y+f+a+n+s+|g+a+n+g+b+a+n+g+|c+r+e+a+m+p+i+e+|t+h+r+e+e+s+o+m+e+|f+e+l+l+a+t+i+o+|c+u+n+n+i+l+|r+i+m+j+o+b+|d+e+e+p+t+h+r+o+a+t+|b+u+t+t+p+l+u+g+|f+i+s+t+i+n+g+|b+u+k+k+a+k+e+|s+h+e+m+a+l+e+|b+i+n+l+a+d+e+n+|h+i+m+m+l+e+r+|g+o+e+b+b+e+l+s+|m+e+n+g+e+l+e+|s+i+e+g+h+e+i+l+|h+e+i+l+h+i+t+|m+i+e+r+d+a+|p+e+n+d+e+j+|c+a+b+r+o+n+|g+i+l+i+p+o+l+l+|m+a+r+i+c+o+n+|h+i+j+o+d+e+p+u+t+|h+i+j+u+e+p+u+t+|p+u+t+a+m+a+d+r+e+|c+h+i+n+g+a+d+|c+h+i+n+g+a+r+|c+a+r+a+l+h+o+|b+u+c+e+t+a+|b+o+c+e+t+a+|f+o+d+e+r+|c+u+z+a+o+|a+r+r+o+m+b+a+d+|p+u+n+h+e+t+|x+o+x+o+t+a+|f+i+l+h+o+d+a+p+u+t+|p+u+t+a+i+n+|s+a+l+o+p+e+|c+o+n+n+a+r+d+|c+o+n+n+a+s+s+e+|e+n+c+u+l+e+|n+i+q+u+e+t+a+m+e+r+e+|c+o+u+i+l+l+e+|v+a+f+f+a+n+c+u+l+|s+t+r+o+n+z+|c+a+z+z+o+|p+u+t+t+a+n+a+|a+r+s+c+h+l+o+c+h+|f+o+t+z+e+|h+u+r+e+n+s+o+h+n+|w+i+c+h+s+e+r+|s+c+h+l+a+m+p+e+|s+c+h+w+u+c+h+t+e+l+|s+c+h+e+i+s+s+|f+i+c+k+e+r+|g+e+f+i+c+k+t+|m+i+s+s+g+e+b+u+r+t+|k+o+n+t+o+l+|n+g+e+n+t+o+t+|b+a+n+g+s+a+t+|j+a+n+c+o+k+|j+a+n+c+u+k+|k+u+r+w+a+|o+r+o+s+p+u+|s+i+k+t+i+r+|p+i+z+d+a+|p+i+z+d+e+c+|b+l+y+a+d+|b+l+y+a+t+|p+i+d+o+r+a+s+|m+u+d+a+k+|z+a+l+u+p+a+|c+h+u+t+i+y+a+|c+h+u+t+i+y+e+|m+a+d+a+r+c+h+o+d+|b+e+h+e+n+c+h+o+d+|b+h+e+n+c+h+o+d+|b+h+o+s+d+i+|b+h+o+s+d+a+|g+a+a+n+d+u+|p+o+u+t+a+n+a+|g+a+m+o+t+o+|s+h+a+r+m+u+t+a+|s+h+a+r+m+o+u+t+a+|k+u+s+e+m+e+k+|k+u+s+o+m+o+|k+o+s+o+m+a+k+';
  word_re constant text := '^(?:a+s+s+|a+r+s+e+|a+n+a+l+|a+n+u+s+|c+u+m+|c+o+c+k+|d+i+c+k+|d+i+k+|f+a+g+|s+e+x+|t+i+t+|t+i+t+t+y+|r+a+p+e+|r+a+p+e+d+|r+a+p+i+n+g+|r+a+p+i+s+t+|f+k+|f+c+k+|s+t+f+u+|w+t+f+|k+y+s+|h+o+e+|p+i+s+s+|p+i+s+s+e+d+|s+p+i+c+|c+h+i+n+k+|g+o+o+k+|c+o+o+n+|d+y+k+e+|h+o+m+o+|p+a+k+i+|n+e+g+r+o+|t+a+r+d+|p+r+i+c+k+|k+n+o+b+|m+i+n+g+e+|t+h+o+t+|m+i+l+f+|b+o+n+e+r+|n+a+z+i+|h+o+r+n+y+|n+u+d+e+|s+l+a+g+|i+s+i+s+|j+i+h+a+d+|k+i+k+e+|b+e+a+n+e+r+|w+e+t+b+a+c+k+|a+d+m+i+n+|m+o+d+e+r+a+t+o+r+|g+e+o+l+i+n+n+|f+u+k+|p+h+u+k+|c+u+c+k+|c+l+i+t+|v+u+l+v+a+|h+e+i+l+|p+u+t+a+|p+u+t+o+|v+e+r+g+a+|c+u+l+o+|j+o+d+e+r+|p+o+r+r+a+|v+i+a+d+o+|m+e+r+d+a+|p+i+r+o+c+a+|f+o+d+a+|p+u+t+e+|m+e+r+d+e+|n+i+q+u+e+|h+u+r+e+|n+u+t+t+e+|f+i+c+k+|f+i+c+k+e+n+|n+e+g+e+r+|a+r+s+c+h+|m+e+m+e+k+|a+n+j+i+n+g+|l+o+n+t+e+|p+e+l+a+c+u+r+|s+u+k+a+|c+y+k+a+|p+i+d+o+r+|g+a+n+d+u+|c+h+u+t+|m+a+l+a+k+a+)s*$';
  other_part_re constant text := 'х+у+и+|х+у+е+|х+у+я+|п+и+з+д+|б+л+я+д+|е+б+а+н+у+|е+б+а+н+ы+|д+о+л+б+а+е+б+|д+о+л+б+о+е+б+|з+а+е+б+|у+е+б+о+к+|у+е+б+и+щ+|п+и+д+о+р+|п+и+д+а+р+|м+у+д+а+к+|г+о+в+н+о+|з+а+л+у+п+|г+а+н+д+о+н+|ш+л+ю+х+|г+и+т+л+е+р+|μ+α+λ+α+κ+α+|γ+α+μ+ω+|γ+α+μ+η+σ+|π+ο+υ+τ+α+ν+|μ+ο+υ+ν+ι+|κ+α+ρ+ι+ο+λ+|π+ο+υ+σ+τ+η+|σ+κ+α+τ+α+|χ+ι+τ+λ+ε+ρ+|ש+ר+מ+ו+ט+|ב+ן+ז+ו+נ+ה+|כ+ו+ס+א+מ+ק+|כ+ו+ס+ע+מ+ק+|כ+ו+ס+א+ח+ת+ך+|מ+ז+ד+י+י+|ל+ז+י+י+ן+|מ+נ+י+א+ק+|ק+ו+ק+ס+י+נ+ל+|ה+י+ט+ל+ר+|च+ू+त+ि+य+|च+ु+त+ि+य+|म+ा+द+र+च+ो+द+|ब+ह+न+च+ो+द+|भ+े+न+च+ो+द+|भ+ो+स+ड+|ग+ा+ं+ड+ू+|ग+ा+ण+्+ड+ू+|र+ं+ड+ी+|र+ण+्+ड+ी+|ल+ौ+ड+़+|ह+ि+ट+ल+र+|ش+ر+م+و+ط+|ك+س+ا+م+ك+|ك+س+م+ك+|ق+ح+ب+|م+ن+ي+و+ك+|ه+ت+ل+ر+';
  other_word_re constant text := '^(?:с+у+к+а+|е+б+а+т+ь+|б+л+я+т+ь+|ж+и+д+|а+д+м+и+н+|α+ρ+χ+ι+δ+ι+|α+ρ+χ+ι+δ+ι+α+|ז+ו+נ+ה+|ז+י+ן+|ז+י+ו+ן+|נ+א+צ+י+|א+ד+מ+י+ן+|ल+ं+ड+|ग+ा+ं+ड+|च+ू+त+)$';
  plain text;
  v text;
  letters text;
  w text;
  words text[];
begin
  if p is null or char_length(p) < 1 or char_length(p) > p_max
     or p <> btrim(p) or p ~ '^[._''-]' or p ~ '  ' then
    return false;
  end if;
  -- Letters of any alphabet, their accents and vowel signs, digits, and a few separators.
  if regexp_replace(p, '[ ._''-]', '', 'g')
     !~ '^([[:alpha:][:digit:]]|[\u0300-\u036f\u0590-\u05ff\u0600-\u06ff\u0900-\u0dff\u0e00-\u0e7f])+$' then
    return false;
  end if;
  -- Invisible or direction-changing characters, and pictures.
  if p ~ '[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\u2600-\u27bf\U0001f000-\U0001faff]' then
    return false;
  end if;
  plain := replace(regexp_replace(normalize(lower(p), NFKD), '[\u0300-\u036f\u0591-\u05c7]', '', 'g'), 'ß', 'ss');
  foreach v in array array[plain, translate(plain, '0134578@$!', 'oieastbasi')] loop
    letters := regexp_replace(v, '[^a-z]', '', 'g');
    if letters ~ part_re or letters ~ word_re then
      return false;
    end if;
    foreach w in array regexp_split_to_array(v, '[^a-z]+') loop
      if w <> '' and w ~ word_re then
        return false;
      end if;
    end loop;
  end loop;
  words := regexp_split_to_array(plain, '[ ._''0-9-]+');
  if array_to_string(words, '') ~ other_part_re then
    return false;
  end if;
  foreach w in array words loop
    if w ~ other_word_re then
      return false;
    end if;
  end loop;
  return true;
end;
$$;
revoke all on function private.valid_label(text, int) from public, anon, authenticated;

-- A username: 2 to 16 characters with a letter in it, one alphabet at a time
-- where letters look alike, no phone numbers and no web addresses.
create or replace function private.valid_username(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select private.valid_label(p, 16)
    and char_length(p) >= 2
    and regexp_replace(p, '[0-9\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]', '', 'g') ~ '[[:alpha:]]'
    and not (p ~* '[a-z\u00c0-\u024f]' and p ~ '[\u0370-\u03ff\u0400-\u052f]')
    and not (p ~ '[\u0370-\u03ff]' and p ~ '[\u0400-\u052f]')
    and char_length(regexp_replace(p, '[^0-9\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]', '', 'g')) <= 6
    and p !~* '[.](com|net|org|io|gg|tv|app|xyz|info|site|online|shop|store|link|ru|ly)$'
$$;
revoke all on function private.valid_username(text) from public, anon, authenticated;

-- What makes two usernames the same: capitals, accents, spaces and separators
-- don't count, and look-alike Cyrillic and Greek letters read as Latin ones.
create or replace function private.name_key(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select translate(
    regexp_replace(replace(regexp_replace(normalize(lower(p), NFKD), '[\u0300-\u036f\u0591-\u05c7]', '', 'g'), 'ß', 'ss'), '[ ._''-]', '', 'g'),
    'авекмнорстухіѕјαβεζηικμνορτυχ', 'abekmhopctyxisjabezhikmnoptyx')
$$;
revoke all on function private.name_key(text) from public, anon, authenticated;

create table if not exists private.usernames (
  name_key   text        primary key,
  name       text        not null,
  member     uuid        unique, -- null once taken down, so nobody can pick it again
  created_at timestamptz not null default now()
);
alter table private.usernames enable row level security;
revoke all on private.usernames from public, anon, authenticated;

-- Names picked per hour, across all players, so nobody can fill the database.
create table if not exists private.username_hours (
  hour timestamptz primary key,
  n    integer     not null default 0
);
alter table private.username_hours enable row level security;
revoke all on private.username_hours from public, anon, authenticated;

-- A player's username: { name }, with name null if they haven't picked one.
create or replace function public.my_username(p_member uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('name', (select name from private.usernames where member = p_member))
$$;
revoke all on function public.my_username(uuid) from public;
grant execute on function public.my_username(uuid) to anon, authenticated;

-- Pick a username, or with p_change swap it for another, which frees the old
-- one. Returns { name }, { name, already } if this player has one and didn't
-- ask to change it, or { error }.
-- p_from: another id of the same player (their device, before it joined a sync
-- code) whose username moves to p_member.
create or replace function public.claim_username(p_member uuid, p_name text, p_change boolean default false, p_from uuid default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mine  text;
  v_key   text;
  v_hour  timestamptz := date_trunc('hour', now());
  v_count int;
begin
  if p_member is null then
    return json_build_object('error', 'invalid');
  end if;
  select name into v_mine from private.usernames where member = p_member;
  if v_mine is not null and not coalesce(p_change, false) then
    return json_build_object('name', v_mine, 'already', true);
  end if;
  if not coalesce(private.valid_username(p_name), false) then
    return json_build_object('error', 'name_invalid');
  end if;
  v_key := private.name_key(p_name);
  if p_from is not null and v_mine is null then
    update private.usernames set member = p_member
    where name_key = v_key and member = p_from
    returning name into v_mine;
    if v_mine is not null then
      return json_build_object('name', v_mine);
    end if;
  end if;
  if v_key = any (array['official','support','staff','mod','mods','owner','system','you','me','anonymous','deleted','explorer','player','null','undefined'])
     or exists (select 1 from private.usernames where name_key = v_key and member is distinct from p_member) then
    return json_build_object('error', 'name_taken');
  end if;
  if v_mine is not null then
    begin
      update private.usernames set name_key = v_key, name = p_name where member = p_member;
    exception when unique_violation then
      return json_build_object('error', 'name_taken'); -- someone else took it a moment ago
    end;
    return json_build_object('name', p_name);
  end if;
  insert into private.username_hours as h (hour, n) values (v_hour, 1)
  on conflict (hour) do update set n = h.n + 1
  returning n into v_count;
  delete from private.username_hours where hour < v_hour - interval '1 day';
  if v_count > 3000 then
    return json_build_object('error', 'busy');
  end if;
  insert into private.usernames (name_key, name, member) values (v_key, p_name, p_member)
  on conflict do nothing;
  if not found then
    -- Someone else took it a moment ago, or this player picked one in another tab.
    select name into v_mine from private.usernames where member = p_member;
    if v_mine is not null then
      return json_build_object('name', v_mine, 'already', true);
    end if;
    return json_build_object('error', 'name_taken');
  end if;
  return json_build_object('name', p_name);
end;
$$;
revoke all on function public.claim_username(uuid, text, boolean, uuid) from public;
grant execute on function public.claim_username(uuid, text, boolean, uuid) to anon, authenticated;

-- "Delete my data" lets go of the username too. True if there was one.
create or replace function public.forget_username(p_member uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.usernames where member = p_member;
  return found;
end;
$$;
revoke all on function public.forget_username(uuid) from public;
grant execute on function public.forget_username(uuid) to anon, authenticated;

-- For the maintainer: take a username down. Its player goes back to a made-up
-- name and may pick another; nobody can pick this one again. Returns the name.
create or replace function private.remove_username(p_name text)
returns text
language sql
set search_path = ''
as $$
  update private.usernames set member = null where name_key = private.name_key(p_name) returning name
$$;
revoke all on function private.remove_username(text) from public, anon, authenticated;

-- The day's board, with usernames where players have picked one.
create or replace function public.day_board(p_mode text, p_day int, p_device uuid default null)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select name, score, device, created_at from private.daily_scores where mode = p_mode and day = p_day
  ),
  me as (select score from s where device = p_device),
  board as (select json_build_object(
    'players', (select count(*) from s),
    'top', coalesce((select json_agg(json_build_object('name', coalesce(u.name, t.name), 'score', t.score, 'me', t.device = p_device)
                                     order by t.score desc, t.created_at)
                     from (select * from s order by score desc, created_at asc limit 10) t
                     left join private.usernames u on u.member = t.device), '[]'::json),
    'mine', (select json_build_object(
               'score', me.score,
               'rank', 1 + (select count(*) from s where s.score > me.score),
               'beaten', (select count(*) from s where s.score < me.score))
             from me)
  ) as payload)
  select case when p_mode = 'themed'
    then (payload::jsonb || '{"themed_ready":true}'::jsonb)::json
    else payload end
  from board
$$;
revoke all on function public.day_board(text, int, uuid) from public;
grant execute on function public.day_board(text, int, uuid) to anon, authenticated;

-- What a group's members see a player as: the username, or the nickname from before usernames.
-- A member with a username keeps a neutral nickname underneath, shown only if the username is taken down.
create or replace function private.spare_nick(p_member uuid)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'Explorer ' || substr(md5(p_member::text), 1, 7)
$$;
revoke all on function private.spare_nick(uuid) from public, anon, authenticated;

create or replace function public.my_groups(p_member uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object(
    'code', g.code, 'name', g.name,
    'nick', coalesce((select u.name from private.usernames u where u.member = p_member), m.nick),
    'members', (select count(*) from private.group_members x where x.code = g.code)
  ) order by m.joined_at), '[]'::json)
  from private.group_members m join private.groups g on g.code = m.code
  where m.member = p_member
$$;
revoke all on function public.my_groups(uuid) from public;
grant execute on function public.my_groups(uuid) to anon, authenticated;

create or replace function public.create_group(p_member uuid, p_name text, p_nick text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_nick text := p_nick;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
begin
  if p_member is null then
    return json_build_object('error', 'invalid');
  end if;
  if not coalesce(private.valid_label(p_name, 24), false) then
    return json_build_object('error', 'name_invalid');
  end if;
  if exists (select 1 from private.usernames where member = p_member) then
    v_nick := private.spare_nick(p_member);
  elsif not coalesce(private.valid_label(p_nick, 16), false) then
    return json_build_object('error', 'nick_invalid');
  end if;
  if (select count(*) from private.group_members where member = p_member) >= 10 then
    return json_build_object('error', 'too_many_groups');
  end if;
  if (select count(*) from private.groups where created_by = p_member and created_at > now() - interval '1 day') >= 5 then
    return json_build_object('error', 'too_many_new');
  end if;
  loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % 31), 1);
    end loop;
    exit when not exists (select 1 from private.groups where code = v_code);
  end loop;
  insert into private.groups (code, name, created_by) values (v_code, p_name, p_member);
  insert into private.group_members (code, member, nick) values (v_code, p_member, v_nick);
  return json_build_object('code', v_code, 'name', p_name);
end;
$$;
revoke all on function public.create_group(uuid, text, text) from public;
grant execute on function public.create_group(uuid, text, text) to anon, authenticated;

create or replace function public.join_group(p_member uuid, p_code text, p_nick text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_name text;
  v_nick text := p_nick;
begin
  if p_member is null then
    return json_build_object('error', 'invalid');
  end if;
  if (select count(*) from private.group_misses where member = p_member and at > now() - interval '1 hour') >= 20 then
    return json_build_object('error', 'too_many_tries');
  end if;
  select name into v_name from private.groups where code = v_code;
  if v_name is null then
    insert into private.group_misses (member) values (p_member);
    return json_build_object('error', 'no_group');
  end if;
  if exists (select 1 from private.group_members where code = v_code and member = p_member) then
    return json_build_object('code', v_code, 'name', v_name,
      'members', (select count(*) from private.group_members where code = v_code));
  end if;
  if (select count(*) from private.group_members where member = p_member) >= 10 then
    return json_build_object('error', 'too_many_groups');
  end if;
  if (select count(*) from private.group_members where code = v_code) >= 50 then
    return json_build_object('error', 'group_full');
  end if;
  if exists (select 1 from private.usernames where member = p_member) then
    v_nick := private.spare_nick(p_member);
  elsif not coalesce(private.valid_label(p_nick, 16), false) then
    return json_build_object('error', 'nick_invalid');
  elsif exists (select 1 from private.group_members m left join private.usernames u on u.member = m.member
                where m.code = v_code and lower(coalesce(u.name, m.nick)) = lower(p_nick)) then
    return json_build_object('error', 'nick_taken');
  end if;
  insert into private.group_members (code, member, nick) values (v_code, p_member, v_nick);
  return json_build_object('code', v_code, 'name', v_name,
    'members', (select count(*) from private.group_members where code = v_code));
end;
$$;
revoke all on function public.join_group(uuid, text, text) from public;
grant execute on function public.join_group(uuid, text, text) to anon, authenticated;

create or replace function public.group_board(p_member uuid, p_code text, p_mode text, p_day int)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select g.name into v_name from private.groups g
  join private.group_members m on m.code = g.code and m.member = p_member
  where g.code = p_code;
  if v_name is null then
    return json_build_object('error', 'not_member');
  end if;
  update private.groups set active_at = now() where code = p_code and active_at < now() - interval '1 hour';
  return json_build_object('code', p_code, 'name', v_name, 'rows', (
    select coalesce(json_agg(json_build_object('nick', r.nick, 'score', r.score, 'me', r.member = p_member)
                    order by r.score desc nulls last, lower(r.nick)), '[]'::json)
    from (
      select coalesce(u.name, m.nick) as nick, m.member, s.score
      from private.group_members m
      left join private.usernames u on u.member = m.member
      left join private.daily_scores s on s.device = m.member and s.mode = p_mode and s.day = p_day
      where m.code = p_code
    ) r
  ));
end;
$$;
revoke all on function public.group_board(uuid, text, text, int) from public;
grant execute on function public.group_board(uuid, text, text, int) to anon, authenticated;

create or replace function public.group_week(p_member uuid, p_code text, p_from int, p_to int)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name    text;
  v_members int;
  v_total   bigint;
  v_goal    int;
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 6 then
    return json_build_object('error', 'bad_week');
  end if;
  select g.name into v_name from private.groups g
  join private.group_members m on m.code = g.code and m.member = p_member
  where g.code = p_code;
  if v_name is null then
    return json_build_object('error', 'not_member');
  end if;
  select count(*) into v_members from private.group_members where code = p_code;
  v_goal := 1000 * v_members;
  select coalesce(sum(s.score), 0) into v_total
  from private.group_members m
  join private.daily_scores s on s.device = m.member and s.mode in ('daily', 'history', 'themed') and s.day between p_from and p_to
  where m.code = p_code;
  if v_total >= v_goal then
    insert into private.group_goals (code, week_from) values (p_code, p_from) on conflict do nothing;
  end if;
  return json_build_object('code', p_code, 'name', v_name, 'from', p_from, 'to', p_to,
    'total', v_total, 'goal', v_goal,
    'reached', exists (select 1 from private.group_goals where code = p_code and week_from = p_from),
    'goals', (select count(*) from private.group_goals where code = p_code),
    'rows', (
      select coalesce(json_agg(json_build_object('nick', r.nick, 'me', r.member = p_member, 'total', r.total)
                      order by r.total desc, lower(r.nick)), '[]'::json)
      from (
        select coalesce(u.name, m.nick) as nick, m.member, coalesce(sum(s.score), 0) as total
        from private.group_members m
        left join private.usernames u on u.member = m.member
        left join private.daily_scores s on s.device = m.member and s.mode in ('daily', 'history', 'themed') and s.day between p_from and p_to
        where m.code = p_code
        group by u.name, m.nick, m.member
      ) r));
end;
$$;
revoke all on function public.group_week(uuid, text, int, int) from public;
grant execute on function public.group_week(uuid, text, int, int) to anon, authenticated;

-- Profiles show the username; the stored nickname stays as it was for players without one.
create or replace function public.publish_profile(p_member uuid, p_nick text, p_data jsonb)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code     text;
  v_nick     text := p_nick;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes    bytea;
begin
  if p_member is not null and exists (select 1 from private.usernames where member = p_member) then
    v_nick := private.spare_nick(p_member);
  elsif p_member is null or not coalesce(private.valid_label(p_nick, 16), false) then
    return json_build_object('error', 'nick');
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) >= 8192 then
    return json_build_object('error', 'too_big');
  end if;
  select code into v_code from private.profiles where member = p_member;
  if v_code is not null then
    update private.profiles set nick = v_nick, data = p_data, updated_at = now() where member = p_member;
    return json_build_object('code', v_code);
  end if;
  if (select count(*) from private.profiles where updated_at > now() - interval '1 minute') > 60 then
    return json_build_object('error', 'busy');
  end if;
  loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % 31), 1);
    end loop;
    exit when not exists (select 1 from private.profiles where code = v_code);
  end loop;
  insert into private.profiles (code, member, nick, data) values (v_code, p_member, v_nick, p_data);
  return json_build_object('code', v_code);
end;
$$;
revoke all on function public.publish_profile(uuid, text, jsonb) from public;
grant execute on function public.publish_profile(uuid, text, jsonb) to anon, authenticated;

create or replace function public.view_profile(p_code text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('nick', coalesce(u.name, p.nick), 'data', p.data, 'updated', p.updated_at)
  from private.profiles p left join private.usernames u on u.member = p.member
  where p.code = upper(p_code) and p_code ~* '^[A-HJ-KM-NP-Z2-9]{8}$'
$$;
revoke all on function public.view_profile(text) from public;
grant execute on function public.view_profile(text) to anon, authenticated;

commit;

-- ---------------------------------------------------------------------------
-- Logins: a username and a password open a player's saved progress on any
-- device. They take the place of sync codes, which still work underneath:
-- each logged-in device holds a random key in the same format, and only the
-- key's hash is kept here. When progress saved under an old sync code gets a
-- login, the code stays as a shared key, so devices linked with it stay linked
-- until the password changes.
-- The browser never sends the password, only a slow hash of it (js/login.js);
-- that is hashed again here with its own salt (bcrypt).
-- Apply from here through COMMIT on an existing Geolinn project.
-- ---------------------------------------------------------------------------
begin;

-- Whose name a taken-down username was, so they can still log in with it.
alter table private.usernames add column if not exists was uuid;

create table if not exists private.logins (
  member     uuid        primary key, -- the leaderboard id, which the username belongs to
  code_hash  text        not null unique references private.sync_progress (code_hash) on delete cascade,
  pass_hash  text        not null,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
alter table private.logins enable row level security;
revoke all on private.logins from public, anon, authenticated;

-- The devices logged in to each login.
create table if not exists private.login_keys (
  key_hash   text        primary key,
  member     uuid        not null references private.logins (member) on delete cascade,
  shared     boolean     not null default false, -- an old sync code, which several devices may hold
  created_at timestamptz not null default now(),
  used_at    timestamptz not null default now()
);
create index if not exists login_keys_member on private.login_keys (member);
alter table private.login_keys enable row level security;
revoke all on private.login_keys from public, anon, authenticated;

-- Tries at a password: at most 10 in 15 minutes, until the right one.
create table if not exists private.login_tries (
  member uuid        primary key references private.logins (member) on delete cascade,
  n      integer     not null default 0,
  since  timestamptz not null default now()
);
alter table private.login_tries enable row level security;
revoke all on private.login_tries from public, anon, authenticated;

comment on table private.sync_progress is 'Geolinn: saved progress. code_hash is the SHA-256 of a sync code, or a random id once it has a login.';

-- The progress that a login key or an old sync code opens: its code_hash.
create or replace function private.sync_row(p_code text)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select l.code_hash from private.login_keys k join private.logins l on l.member = k.member
     where k.key_hash = private.sync_hash(p_code)),
    private.sync_hash(p_code))
$$;
revoke all on function private.sync_row(text) from public, anon, authenticated;

-- A new key for one device of a login.
create or replace function private.new_login_key(p_member uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_key   text := '';
  v_bytes bytea := extensions.gen_random_bytes(12);
begin
  for i in 0..11 loop
    v_key := v_key || substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', 1 + (get_byte(v_bytes, i) & 31), 1);
  end loop;
  insert into private.login_keys (key_hash, member) values (private.sync_hash(v_key), p_member);
  return v_key;
end;
$$;
revoke all on function private.new_login_key(uuid) from public, anon, authenticated;

-- The leaderboard id in saved progress, or null.
create or replace function private.board_of(p_state jsonb)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when p_state->>'boardId' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then (p_state->>'boardId')::uuid end
$$;
revoke all on function private.board_of(jsonb) from public, anon, authenticated;

-- The saved progress, { state, version, login }, or null if there is none:
-- a device whose key is gone has been logged out.
create or replace function public.load_progress(p_code text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('state', p.state, 'version', p.version,
    'login', exists (select 1 from private.logins l where l.code_hash = p.code_hash))
  from private.sync_progress p
  where p.code_hash = private.sync_row(p_code)
$$;
revoke all on function public.load_progress(text) from public;
grant execute on function public.load_progress(text) to anon, authenticated;

-- As before, now also with a login's key. p_version 0 makes a new one.
create or replace function public.save_progress(p_code text, p_state jsonb, p_version int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.sync_row(p_code);
  v_hour timestamptz := date_trunc('hour', now());
  v_count int;
  v_new int;
begin
  if v_hash is null or p_state is null or jsonb_typeof(p_state) <> 'object'
     or pg_column_size(p_state) > 1000000 or p_version is null or p_version < 0 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  if pg_total_relation_size('private.sync_progress') > 150 * 1024 * 1024 then
    raise exception 'sync storage is full' using errcode = '53100';
  end if;
  if p_version = 0 then
    insert into private.sync_new_codes as c (hour, n) values (v_hour, 1)
    on conflict (hour) do update set n = c.n + 1
    returning n into v_count;
    if v_count > 2000 then
      raise exception 'too many new logins this hour' using errcode = '54000';
    end if;
    delete from private.sync_new_codes where hour < v_hour - interval '1 day';
    insert into private.sync_progress (code_hash, state) values (v_hash, p_state)
    on conflict (code_hash) do nothing
    returning version into v_new;
  else
    update private.sync_progress
    set state = p_state, version = version + 1, updated_at = now()
    where code_hash = v_hash and version = p_version
    returning version into v_new;
    update private.login_keys set used_at = now()
    where key_hash = private.sync_hash(p_code) and used_at < now() - interval '1 day';
  end if;
  return v_new;
end;
$$;
revoke all on function public.save_progress(text, jsonb, int) from public;
grant execute on function public.save_progress(text, jsonb, int) to anon, authenticated;

create or replace function public.delete_progress(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.sync_progress where code_hash = private.sync_row(p_code); -- and its login
  return found;
end;
$$;
revoke all on function public.delete_progress(text) from public;
grant execute on function public.delete_progress(text) to anon, authenticated;

-- Give saved progress a login: { ok, key } with this device's own key, or
-- { error }: no_progress, no_name (pick a username first) or exists.
create or replace function public.create_login(p_code text, p_pass text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old    text := private.sync_row(p_code);
  v_new    text := encode(extensions.gen_random_bytes(32), 'hex');
  v_member uuid;
begin
  if coalesce(p_pass !~ '^[0-9a-f]{64}$', true) then
    return json_build_object('error', 'invalid');
  end if;
  select private.board_of(state) into v_member from private.sync_progress where code_hash = v_old;
  if v_member is null then
    return json_build_object('error', 'no_progress');
  end if;
  if exists (select 1 from private.logins where member = v_member or code_hash = v_old) then
    return json_build_object('error', 'exists');
  end if;
  if not exists (select 1 from private.usernames where member = v_member) then
    return json_build_object('error', 'no_name');
  end if;
  update private.sync_progress set code_hash = v_new where code_hash = v_old;
  if not found then
    return json_build_object('error', 'exists'); -- another device got there a moment ago
  end if;
  insert into private.logins (member, code_hash, pass_hash)
  values (v_member, v_new, extensions.crypt(p_pass, extensions.gen_salt('bf', 10)));
  insert into private.login_keys (key_hash, member, shared) values (v_old, v_member, true);
  return json_build_object('ok', true, 'key', private.new_login_key(v_member));
end;
$$;
revoke all on function public.create_login(text, text) from public;
grant execute on function public.create_login(text, text) to anon, authenticated;

-- Log a device in: { key, name }, or { error }: unknown (nobody has that name),
-- no_login (they haven't made one), wrong, or wait (too many tries).
create or replace function public.log_in(p_name text, p_pass text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
  v_hash   text;
  v_tries  int;
  v_key    text;
begin
  select coalesce(member, was) into v_member from private.usernames where name_key = private.name_key(left(p_name, 40));
  if v_member is null then
    return json_build_object('error', 'unknown');
  end if;
  select pass_hash into v_hash from private.logins where member = v_member;
  if v_hash is null then
    return json_build_object('error', 'no_login');
  end if;
  -- Counted before the password is checked, so tries sent all at once count too.
  insert into private.login_tries as t (member, n) values (v_member, 1)
  on conflict (member) do update set
    n = case when t.since < now() - interval '15 minutes' then 1 else t.n + 1 end,
    since = case when t.since < now() - interval '15 minutes' then now() else t.since end
  returning n into v_tries;
  if v_tries > 10 then
    return json_build_object('error', 'wait');
  end if;
  if coalesce(p_pass !~ '^[0-9a-f]{64}$', true) or extensions.crypt(p_pass, v_hash) <> v_hash then
    return json_build_object('error', 'wrong');
  end if;
  delete from private.login_tries where member = v_member;
  v_key := private.new_login_key(v_member);
  -- The 20 devices used last stay logged in.
  delete from private.login_keys where member = v_member and key_hash not in (
    select key_hash from private.login_keys where member = v_member order by used_at desc, created_at desc limit 20);
  return json_build_object('key', v_key, 'name', (select name from private.usernames where member = v_member));
end;
$$;
revoke all on function public.log_in(text, text) from public;
grant execute on function public.log_in(text, text) to anon, authenticated;

-- A device that logs in can bring its own things along: its username, groups,
-- profile and this week's scores move over where the login has none of its own.
create or replace function public.bring_along(p_code text, p_from uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
begin
  select member into v_member from private.login_keys where key_hash = private.sync_hash(p_code);
  if v_member is null then
    return json_build_object('error', 'logged_out');
  end if;
  if p_from is null or p_from = v_member or exists (select 1 from private.logins where member = p_from) then
    return json_build_object('ok', true);
  end if;
  if exists (select 1 from private.usernames where member = v_member) then
    delete from private.usernames where member = p_from; -- free for someone else
  else
    update private.usernames set member = v_member where member = p_from;
  end if;
  update private.group_members m set member = v_member
  where m.member = p_from
    and not exists (select 1 from private.group_members x where x.code = m.code and x.member = v_member);
  delete from private.group_members where member = p_from;
  update private.groups set created_by = v_member where created_by = p_from;
  update private.profiles set member = v_member
  where member = p_from and not exists (select 1 from private.profiles where member = v_member);
  delete from private.profiles where member = p_from;
  insert into private.daily_scores (mode, day, device, score, name, created_at)
  select mode, day, v_member, score, name, created_at from private.daily_scores where device = p_from
  on conflict do nothing;
  delete from private.daily_scores where device = p_from;
  return json_build_object('ok', true);
end;
$$;
revoke all on function public.bring_along(text, uuid) from public;
grant execute on function public.bring_along(text, uuid) to anon, authenticated;

-- A new password, from any logged-in device: { ok, key }. Every key stops
-- working, so the other devices are logged out and this one gets a new key.
create or replace function public.change_password(p_code text, p_pass text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
begin
  if coalesce(p_pass !~ '^[0-9a-f]{64}$', true) then
    return json_build_object('error', 'invalid');
  end if;
  select member into v_member from private.login_keys where key_hash = private.sync_hash(p_code);
  if v_member is null then
    return json_build_object('error', 'logged_out');
  end if;
  update private.logins set pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), changed_at = now()
  where member = v_member;
  delete from private.login_keys where member = v_member;
  delete from private.login_tries where member = v_member;
  return json_build_object('ok', true, 'key', private.new_login_key(v_member));
end;
$$;
revoke all on function public.change_password(text, text) from public;
grant execute on function public.change_password(text, text) to anon, authenticated;

-- Log this device out. An old sync code stays, for the other devices that
-- hold it. True if the device was logged in.
create or replace function public.log_out(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from private.login_keys where key_hash = private.sync_hash(p_code);
  if not found then
    return false;
  end if;
  delete from private.login_keys where key_hash = private.sync_hash(p_code) and not shared;
  return true;
end;
$$;
revoke all on function public.log_out(text) from public;
grant execute on function public.log_out(text) to anon, authenticated;

-- "Delete my login": the login, everything saved in it, the username, the
-- public profile, the places in groups and this week's scores. True if deleted.
create or replace function public.delete_account(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row    text := private.sync_row(p_code);
  v_member uuid;
begin
  select private.board_of(state) into v_member from private.sync_progress where code_hash = v_row;
  if not found then
    return false;
  end if;
  delete from private.sync_progress where code_hash = v_row; -- and with it the login and its devices
  if v_member is not null then
    delete from private.usernames where member = v_member;
    update private.usernames set was = null where was = v_member;
    delete from private.profiles where member = v_member;
    delete from private.daily_scores where device = v_member;
    delete from private.groups g
    where exists (select 1 from private.group_members m where m.code = g.code and m.member = v_member)
      and not exists (select 1 from private.group_members m where m.code = g.code and m.member <> v_member);
    delete from private.group_members where member = v_member;
  end if;
  return true;
end;
$$;
revoke all on function public.delete_account(text) from public;
grant execute on function public.delete_account(text) to anon, authenticated;

-- Taking a username down keeps its player's login: they log in with the old
-- name and can pick another.
create or replace function private.remove_username(p_name text)
returns text
language sql
set search_path = ''
as $$
  update private.usernames set was = coalesce(member, was), member = null
  where name_key = private.name_key(p_name) returning name
$$;
revoke all on function private.remove_username(text) from public, anon, authenticated;

commit;
