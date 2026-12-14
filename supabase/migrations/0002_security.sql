-- 0002: автор самодобавленных участников + замок от обхода лимита 2 секунды.
-- Выполнять в Supabase → SQL Editor → Run (повторно запускать не нужно: if not exists).

alter table public.nominees
  add column if not exists added_by uuid references auth.users (id) on delete set null;

create or replace function public.votes_guard()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not public.voting_open() then
    raise exception 'voting_closed';
  end if;
  -- параллельные запросы одного человека не обходят лимит 2 секунды
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if exists (
    select 1 from votes
     where user_id = new.user_id
       and updated_at > now() - interval '2 seconds'
  ) then
    raise exception 'rate_limited';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
