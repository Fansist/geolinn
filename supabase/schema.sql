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
create policy "Anyone can read answer counts"
  on public.answer_counts for select
  to anon, authenticated
  using (true);
revoke insert, update, delete, truncate on public.answer_counts from anon, authenticated;
grant select on public.answer_counts to anon, authenticated;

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

-- Counts for up to 10 prompts in one call: { "prompt-id": [["answerkey", n], ...], ... }, most common first.
create or replace function public.answer_counts_for(p_prompts text[])
returns json
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(json_object_agg(p.id, coalesce(c.rows, '[]'::json)), '{}'::json)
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
  ) c on true;
$$;

revoke all on function public.submit_answer(uuid, text, text) from public;
revoke all on function public.answer_counts_for(text[]) from public;
grant execute on function public.submit_answer(uuid, text, text) to anon, authenticated;
grant execute on function public.answer_counts_for(text[]) to anon, authenticated;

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
  me as (select score from s where device = p_device)
  select json_build_object(
    'players', (select count(*) from s),
    'top', coalesce((select json_agg(json_build_object('name', t.name, 'score', t.score, 'me', t.device = p_device))
                     from (select * from s order by score desc, created_at asc limit 10) t), '[]'::json),
    'mine', (select json_build_object(
               'score', me.score,
               'rank', 1 + (select count(*) from s where s.score > me.score),
               'beaten', (select count(*) from s where s.score < me.score))
             from me)
  )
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
  if p_device is null or p_mode not in ('daily', 'history')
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
