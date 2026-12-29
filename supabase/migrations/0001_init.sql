-- Private Youtube: tables, sign-up trigger, access rules and grants.
-- Runs as one transaction: if any statement fails, nothing is kept.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One profile per account. A profile is a channel.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  channel_name text not null
    constraint profiles_channel_name_length
    check (char_length(btrim(channel_name)) between 1 and 50),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Untitled',
  description text not null default '',
  ik_file_id text not null unique,
  ik_path text not null unique,
  duration_seconds numeric check (duration_seconds >= 0),
  thumb_offset_seconds numeric not null default 0
    check (thumb_offset_seconds >= 0),
  is_published boolean not null default false,
  is_members_only boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- The file must sit directly inside its owner's folder:
  --   /videos/<creator_id>/<file name>
  -- The file name can't contain a slash, or characters that would change what
  -- an ImageKit URL points at (? # % : , \ and whitespace), or be "." or "..".
  constraint videos_ik_path_in_owner_folder check (
    ik_path ~ ('^/videos/' || creator_id::text || '/[^/\\?#%:,[:space:][:cntrl:]]+$')
    and ik_path !~ '/\.{1,2}$'
  )
);

create index videos_published_created_idx
  on public.videos (is_published, created_at desc);
create index videos_creator_created_idx
  on public.videos (creator_id, created_at desc);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index playlists_creator_idx on public.playlists (creator_id);

create table public.playlist_items (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  video_id uuid not null references public.videos (id) on delete cascade,
  position integer not null,
  primary key (playlist_id, video_id)
);

create index playlist_items_video_idx on public.playlist_items (video_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Creates the profile when someone signs up. The name comes from the sign-up
-- form, then the part of the email before the @, then "Channel". It is trimmed
-- to fit the length rule so that a bad name can never block a sign-up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, channel_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(left(btrim(new.raw_user_meta_data ->> 'channel_name'), 50)), ''),
      nullif(btrim(left(split_part(new.email, '@', 1), 50)), ''),
      'Channel'
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger videos_set_updated_at
  before update on public.videos
  for each row execute function public.set_updated_at();

-- Only the triggers may run these.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Access rules (row level security): which rows
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;

-- profiles
create policy "Anyone can view profiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- videos
-- is_members_only is left out on purpose: signed-out visitors see members-only
-- videos as locked cards. /api/sign decides who can play them.
create policy "Published videos are visible to all, drafts to their owner"
  on public.videos for select
  to anon, authenticated
  using (is_published or creator_id = (select auth.uid()));

create policy "Creators can add their own videos"
  on public.videos for insert
  to authenticated
  with check (creator_id = (select auth.uid()));

create policy "Creators can update their own videos"
  on public.videos for update
  to authenticated
  using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));

create policy "Creators can delete their own videos"
  on public.videos for delete
  to authenticated
  using (creator_id = (select auth.uid()));

-- playlists
create policy "Anyone can view playlists"
  on public.playlists for select
  to anon, authenticated
  using (true);

create policy "Creators can add their own playlists"
  on public.playlists for insert
  to authenticated
  with check (creator_id = (select auth.uid()));

create policy "Creators can update their own playlists"
  on public.playlists for update
  to authenticated
  using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));

create policy "Creators can delete their own playlists"
  on public.playlists for delete
  to authenticated
  using (creator_id = (select auth.uid()));

-- playlist_items
create policy "Playlist items are visible when their video is"
  on public.playlist_items for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.videos v
      where v.id = video_id
        and (v.is_published or v.creator_id = (select auth.uid()))
    )
  );

create policy "Creators can add their own videos to their own playlists"
  on public.playlist_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.creator_id = (select auth.uid())
    )
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.creator_id = (select auth.uid())
    )
  );

create policy "Creators can reorder their own playlists"
  on public.playlist_items for update
  to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.creator_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.creator_id = (select auth.uid())
    )
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.creator_id = (select auth.uid())
    )
  );

create policy "Creators can remove items from their own playlists"
  on public.playlist_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.creator_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Grants: which operations and columns
-- ---------------------------------------------------------------------------

-- This project grants everything on new tables by default. Start from nothing.
revoke all on table
  public.profiles, public.videos, public.playlists, public.playlist_items
  from public, anon, authenticated;

grant select on table
  public.profiles, public.videos, public.playlists, public.playlist_items
  to anon, authenticated;

-- Profiles are created by the trigger and deleted with the account.
grant update (channel_name, avatar_url)
  on table public.profiles to authenticated;

-- ik_file_id and ik_path are set once, at upload, and can't be changed after.
grant insert (
    creator_id, title, description, ik_file_id, ik_path,
    duration_seconds, thumb_offset_seconds, is_published, is_members_only
  ), update (
    title, description, duration_seconds, thumb_offset_seconds,
    is_published, is_members_only
  ), delete
  on table public.videos to authenticated;

grant insert (creator_id, title, description),
  update (title, description),
  delete
  on table public.playlists to authenticated;

grant insert, update, delete
  on table public.playlist_items to authenticated;

commit;
