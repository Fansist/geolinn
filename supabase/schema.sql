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
