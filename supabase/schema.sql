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
