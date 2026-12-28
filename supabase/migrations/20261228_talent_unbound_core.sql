-- =============================================================================
-- TALENT UNBOUND — Core Social, Chat, Live & Profile Schema (Additive Only)
-- =============================================================================
-- Safety guarantees:
--   * Strictly isolated to Talent Unbound `talent_*` tables.
--   * Does NOT modify any GRSEI table (`grsei_media`, etc.) or donation data.
--   * Does NOT modify or drop existing `tu_*` PayPal wallet/ledger tables.
--   * Idempotent: safe to run more than once in Supabase SQL Editor.
--   * Row Level Security (RLS) enabled on every table.
-- =============================================================================

-- 1. Optional additive columns on existing core tables
alter table public.talent_creators
  add column if not exists phone text,
  add column if not exists avatar_url text,
  add column if not exists cover_url text;

alter table public.talent_posts
  add column if not exists duration_seconds integer,
  add column if not exists views_count integer not null default 0;

-- 2. Follows
create table if not exists public.talent_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint talent_follows_no_self check (follower_id <> following_id)
);

alter table public.talent_follows enable row level security;

drop policy if exists "talent_follows_select_public" on public.talent_follows;
create policy "talent_follows_select_public"
  on public.talent_follows for select
  using (true);

drop policy if exists "talent_follows_insert_own" on public.talent_follows;
create policy "talent_follows_insert_own"
  on public.talent_follows for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "talent_follows_delete_own" on public.talent_follows;
create policy "talent_follows_delete_own"
  on public.talent_follows for delete
  to authenticated
  using (auth.uid() = follower_id);

-- 3. Post Likes
create table if not exists public.talent_likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.talent_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

alter table public.talent_likes enable row level security;

drop policy if exists "talent_likes_select_public" on public.talent_likes;
create policy "talent_likes_select_public"
  on public.talent_likes for select
  using (true);

drop policy if exists "talent_likes_insert_own" on public.talent_likes;
create policy "talent_likes_insert_own"
  on public.talent_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "talent_likes_delete_own" on public.talent_likes;
create policy "talent_likes_delete_own"
  on public.talent_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Saved Posts (private per user)
create table if not exists public.talent_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.talent_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

alter table public.talent_saves enable row level security;

drop policy if exists "talent_saves_select_own" on public.talent_saves;
create policy "talent_saves_select_own"
  on public.talent_saves for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "talent_saves_insert_own" on public.talent_saves;
create policy "talent_saves_insert_own"
  on public.talent_saves for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "talent_saves_delete_own" on public.talent_saves;
create policy "talent_saves_delete_own"
  on public.talent_saves for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Post Comments
create table if not exists public.talent_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.talent_posts(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_name text not null,
  body text not null check (char_length(body) between 1 and 800),
  created_at timestamptz not null default now()
);

create index if not exists idx_talent_comments_post_created
  on public.talent_comments (post_id, created_at asc);

alter table public.talent_comments enable row level security;

drop policy if exists "talent_comments_select_public" on public.talent_comments;
create policy "talent_comments_select_public"
  on public.talent_comments for select
  using (true);

drop policy if exists "talent_comments_insert_own" on public.talent_comments;
create policy "talent_comments_insert_own"
  on public.talent_comments for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "talent_comments_delete_own" on public.talent_comments;
create policy "talent_comments_delete_own"
  on public.talent_comments for delete
  to authenticated
  using (auth.uid() = creator_id);

-- 6. Direct Messages (strictly private to sender & recipient)
create table if not exists public.talent_dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null,
  message text not null check (char_length(message) between 1 and 1500),
  created_at timestamptz not null default now(),
  constraint talent_dm_no_self check (sender_id <> recipient_id)
);

create index if not exists idx_talent_dm_thread_created
  on public.talent_dm_messages (thread_key, created_at asc);

alter table public.talent_dm_messages enable row level security;

drop policy if exists "talent_dm_select_participants" on public.talent_dm_messages;
create policy "talent_dm_select_participants"
  on public.talent_dm_messages for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "talent_dm_insert_sender" on public.talent_dm_messages;
create policy "talent_dm_insert_sender"
  on public.talent_dm_messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

-- 7. Creator Support Messages (creator <-> GRSEI admin)
create table if not exists public.talent_support_messages (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_name text not null,
  creator_email text not null,
  sender_role text not null check (sender_role in ('creator', 'admin')),
  sender_name text not null,
  message text not null check (char_length(message) between 1 and 1500),
  created_at timestamptz not null default now()
);

create index if not exists idx_talent_support_creator_created
  on public.talent_support_messages (creator_id, created_at asc);

alter table public.talent_support_messages enable row level security;

drop policy if exists "talent_support_select_own_or_admin" on public.talent_support_messages;
create policy "talent_support_select_own_or_admin"
  on public.talent_support_messages for select
  to authenticated
  using (
    auth.uid() = creator_id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'sebastien@grseirefugeesports.org'
  );

drop policy if exists "talent_support_insert_creator_or_admin" on public.talent_support_messages;
create policy "talent_support_insert_creator_or_admin"
  on public.talent_support_messages for insert
  to authenticated
  with check (
    (auth.uid() = creator_id and sender_role = 'creator')
    or (
      sender_role = 'admin'
      and lower(coalesce(auth.jwt() ->> 'email', '')) = 'sebastien@grseirefugeesports.org'
    )
  );

-- 8. LIVE Rooms & Events
create table if not exists public.talent_live_rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null,
  host_avatar_url text,
  title text not null check (char_length(title) between 1 and 120),
  category text not null default 'Live Talent',
  goal_label text,
  status text not null default 'live' check (status in ('live', 'ended')),
  viewers_count integer not null default 1 check (viewers_count >= 0),
  gifts_received_coins integer not null default 0 check (gifts_received_coins >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

alter table public.talent_live_rooms enable row level security;

drop policy if exists "talent_live_rooms_select_public" on public.talent_live_rooms;
create policy "talent_live_rooms_select_public"
  on public.talent_live_rooms for select
  using (true);

drop policy if exists "talent_live_rooms_insert_host" on public.talent_live_rooms;
create policy "talent_live_rooms_insert_host"
  on public.talent_live_rooms for insert
  to authenticated
  with check (auth.uid() = host_id);

drop policy if exists "talent_live_rooms_update_host_or_admin" on public.talent_live_rooms;
create policy "talent_live_rooms_update_host_or_admin"
  on public.talent_live_rooms for update
  to authenticated
  using (
    auth.uid() = host_id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'sebastien@grseirefugeesports.org'
  );

create table if not exists public.talent_live_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talent_live_rooms(id) on delete cascade,
  event_type text not null check (event_type in ('chat', 'gift')),
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  message text not null check (char_length(message) between 1 and 300),
  gift_id text,
  gift_name text,
  gift_coins integer check (gift_coins is null or gift_coins > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_talent_live_events_room_created
  on public.talent_live_events (room_id, created_at asc);

alter table public.talent_live_events enable row level security;

drop policy if exists "talent_live_events_select_public" on public.talent_live_events;
create policy "talent_live_events_select_public"
  on public.talent_live_events for select
  using (true);

-- Note: Gift events must be written server-side (via atomic PayPal/wallet ledger RPC)
-- so clients cannot forge gift totals directly. Only chat events are insertable by authenticated users.
drop policy if exists "talent_live_events_insert_chat_own" on public.talent_live_events;
create policy "talent_live_events_insert_chat_own"
  on public.talent_live_events for insert
  to authenticated
  with check (auth.uid() = sender_id and event_type = 'chat');

-- 9. Creator Sounds Library
create table if not exists public.talent_sounds (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  artist_name text not null,
  genre text not null default 'Afrobeat',
  duration_seconds integer not null default 30 check (duration_seconds between 1 and 600),
  audio_url text,
  work_with_artists boolean not null default false,
  uses_count integer not null default 0 check (uses_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.talent_sounds enable row level security;

drop policy if exists "talent_sounds_select_public" on public.talent_sounds;
create policy "talent_sounds_select_public"
  on public.talent_sounds for select
  using (true);

drop policy if exists "talent_sounds_insert_own" on public.talent_sounds;
create policy "talent_sounds_insert_own"
  on public.talent_sounds for insert
  to authenticated
  with check (auth.uid() = creator_id);

-- 10. Enable Supabase Realtime for interactive social tables
do $$
begin
  alter publication supabase_realtime add table public.talent_comments;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.talent_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.talent_dm_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.talent_live_rooms;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.talent_live_events;
exception when duplicate_object then null;
end $$;

-- 11. Optional atomic view counter helper (safe public increment)
create or replace function public.talent_increment_post_view(p_post_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  update public.talent_posts
     set views_count = coalesce(views_count, 0) + 1
   where id = p_post_id
     and published = true
  returning views_count into v_next;
  return v_next;
end;
$$;

grant execute on function public.talent_increment_post_view(uuid) to anon, authenticated;

-- 12. Ensure existing creators can update ONLY their own row in talent_creators
alter table public.talent_creators enable row level security;

drop policy if exists "talent_creators_update_own" on public.talent_creators;
create policy "talent_creators_update_own"
  on public.talent_creators for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- =============================================================================
-- MANUAL CLEANUP (OPTIONAL — run ONLY if you want to wipe test posts/creators)
-- =============================================================================
-- delete from public.talent_posts;
-- delete from public.talent_creators;
