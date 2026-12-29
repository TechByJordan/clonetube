-- Watch-only accounts. Only accounts on a private list may add, edit or delete.
-- Everyone else can sign in and watch. Locked accounts (the shared demo login)
-- also can't change their own sign-in details.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table private.account_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  can_create boolean not null default false,
  is_locked boolean not null default false
);
revoke all on table private.account_access from public, anon, authenticated;
alter table private.account_access enable row level security;

create function private.can_create() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.account_access
    where user_id = (select auth.uid()) and can_create
  );
$$;

-- Lets the site's server ask the same question.
create function public.can_create() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.can_create();
$$;

revoke execute on function private.can_create(), public.can_create() from public, anon;
grant execute on function private.can_create(), public.can_create() to authenticated;

-- "Restrictive" rules must pass as well as the existing ones.
do $$
declare t text;
begin
  foreach t in array array['videos', 'playlists', 'playlist_items'] loop
    execute format('create policy "Only creators can add" on public.%I as restrictive for insert to authenticated with check ((select private.can_create()))', t);
    execute format('create policy "Only creators can update" on public.%I as restrictive for update to authenticated using ((select private.can_create()))', t);
    execute format('create policy "Only creators can delete" on public.%I as restrictive for delete to authenticated using ((select private.can_create()))', t);
  end loop;
end $$;

create policy "Only creators can update" on public.profiles
  as restrictive for update to authenticated
  using ((select private.can_create()));

-- Locked accounts can't change their sign-in details.
create function private.protect_locked_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from private.account_access where user_id = old.id and is_locked
  ) then
    raise exception 'This account is locked.';
  end if;
  return new;
end $$;
revoke execute on function private.protect_locked_account() from public, anon, authenticated;

create trigger protect_locked_account
  before update on auth.users for each row
  when (
    new.encrypted_password is distinct from old.encrypted_password
    or new.email is distinct from old.email
    or new.email_change is distinct from old.email_change
    or new.phone is distinct from old.phone
    or new.phone_change is distinct from old.phone_change
    or new.raw_user_meta_data is distinct from old.raw_user_meta_data
  )
  execute function private.protect_locked_account();

commit;
