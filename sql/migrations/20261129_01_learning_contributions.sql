-- Opt-in learning: questions that a visitor explicitly agreed to share, waiting for the
-- owner (national super admin) to approve or reject them.
-- Stores only the cleaned question text, its language and the hash of a random deletion
-- token kept on the visitor's own phone. No IP, account, name, location or audio.
-- Rejected rows are deleted. Unreviewed rows are deleted after 90 days (on the next insert).
-- Small on purpose: at most 5000 rows.
-- Additive migration.

begin;

create table if not exists public.learning_contributions (
  id bigint generated always as identity primary key,
  lang text not null check (lang in ('rw', 'en', 'fr')),
  question text not null check (char_length(question) between 5 and 300),
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (token_hash, question)
);

alter table public.learning_contributions enable row level security;
revoke all on table public.learning_contributions from public, anon, authenticated, service_role;

create or replace function public.contribute_learning_v1(p_lang text, p_question text, p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $contribute$
begin
  if p_lang is null or p_lang not in ('rw', 'en', 'fr')
     or p_question is null or char_length(p_question) not between 5 and 300
     or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  delete from public.learning_contributions
  where status = 'pending' and created_at < now() - interval '90 days';

  if (select count(*) from public.learning_contributions) >= 5000
     or (select count(*) from public.learning_contributions where token_hash = p_token_hash) >= 200 then
    return false;
  end if;

  insert into public.learning_contributions (lang, question, token_hash)
  values (p_lang, p_question, p_token_hash)
  on conflict (token_hash, question) do nothing;
  return true;
end;
$contribute$;

create or replace function public.delete_my_learning_v1(p_token_hash text)
returns integer
language plpgsql
security definer
set search_path = ''
as $forget$
declare
  v_count integer;
begin
  delete from public.learning_contributions where token_hash = p_token_hash;
  get diagnostics v_count = row_count;
  return v_count;
end;
$forget$;

create or replace function public.is_learning_reviewer_v1()
returns boolean
language sql
stable
security definer
set search_path = ''
as $reviewer$
  select auth.uid() is not null and exists (
    select 1 from public.admin_role_assignments a
    where a.user_id = auth.uid()
      and a.role_code = 'national_super_admin'
      and a.assignment_status = 'active'
      and a.valid_from <= now()
      and (a.valid_until is null or a.valid_until > now())
  );
$reviewer$;

create or replace function public.list_learning_v1(p_status text default 'pending', p_limit integer default 100)
returns table (id bigint, lang text, question text, status text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $list_learning$
begin
  if not public.is_learning_reviewer_v1() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return query
    select c.id, c.lang, c.question, c.status, c.created_at
    from public.learning_contributions c
    where c.status = p_status
    order by c.created_at
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$list_learning$;

create or replace function public.review_learning_v1(p_id bigint, p_decision text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $review_learning$
begin
  if not public.is_learning_reviewer_v1() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_decision = 'approve' then
    update public.learning_contributions set status = 'approved', reviewed_at = now() where id = p_id;
  elsif p_decision = 'reject' then
    delete from public.learning_contributions where id = p_id;
  else
    return false;
  end if;
  return found;
end;
$review_learning$;

revoke all on function public.contribute_learning_v1(text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.delete_my_learning_v1(text) from public, anon, authenticated, service_role;
revoke all on function public.is_learning_reviewer_v1() from public, anon, authenticated, service_role;
revoke all on function public.list_learning_v1(text, integer) from public, anon, authenticated, service_role;
revoke all on function public.review_learning_v1(bigint, text) from public, anon, authenticated, service_role;
grant execute on function public.contribute_learning_v1(text, text, text) to service_role;
grant execute on function public.delete_my_learning_v1(text) to service_role;
grant execute on function public.list_learning_v1(text, integer) to authenticated;
grant execute on function public.review_learning_v1(bigint, text) to authenticated;

commit;
