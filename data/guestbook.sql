-- 방명록 표. Supabase 의 SQL Editor 에 붙여 넣고 Run 을 한 번 누른다. 다시 실행해도 글은 지워지지 않는다.
create table if not exists public.guestbook (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 10),
  msg text not null check (char_length(btrim(msg)) between 1 and 200),
  k uuid not null,                          -- 쓴 사람의 기기만 아는 지우기 열쇠. 밖에서 읽을 수 없다
  at timestamptz not null default now()
);

-- 누구나 읽고 쓸 수 있지만, 고치거나 남의 글을 지울 수는 없다
alter table public.guestbook enable row level security;
drop policy if exists guestbook_read on public.guestbook;
drop policy if exists guestbook_write on public.guestbook;
create policy guestbook_read on public.guestbook for select to anon using (true);
create policy guestbook_write on public.guestbook for insert to anon with check (true);
revoke all on public.guestbook from anon, authenticated;
grant select (id, name, msg, at) on public.guestbook to anon;
grant insert (name, msg, k) on public.guestbook to anon;

-- 장난 막기: 1분에 10개, 모두 3000개까지
create or replace function public.guestbook_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.guestbook where at > now() - interval '1 minute') >= 10 then raise exception 'too fast'; end if;
  if (select count(*) from public.guestbook) >= 3000 then raise exception 'full'; end if;
  return new;
end $$;
revoke all on function public.guestbook_limit() from public, anon, authenticated;
drop trigger if exists guestbook_limit on public.guestbook;
create trigger guestbook_limit before insert on public.guestbook for each row execute function public.guestbook_limit();

-- 내가 쓴 글 지우기
create or replace function public.guestbook_del(i bigint, key uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.guestbook where id = i and k = key;
  return found;
end $$;
revoke all on function public.guestbook_del(bigint, uuid) from public, authenticated;
grant execute on function public.guestbook_del(bigint, uuid) to anon;
notify pgrst, 'reload schema';
