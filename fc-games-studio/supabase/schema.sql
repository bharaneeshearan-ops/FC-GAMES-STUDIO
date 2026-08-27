-- ============================================================
-- FC Games Studio — Supabase schema
-- Run this in the Supabase SQL editor (or `supabase db push`)
-- ============================================================

-- ---------- extensions ----------
create extension if not exists "uuid-ossp";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text,
  status text not null default 'offline'
    check (status in ('online','offline','away','dnd','invisible','in_game')),
  status_message text,
  in_game_name text,
  launcher_token uuid not null default uuid_generate_v4(),
  theme text not null default 'pitch_black' check (theme in ('pitch_black','dark_gray')),
  upi_vpa text,
  upi_payee_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists upi_vpa text;
alter table public.profiles add column if not exists upi_payee_name text;

-- ---------- games ----------
create table if not exists public.games (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  exe_path text not null,
  cover_url text,
  genre text,
  notes text,
  release_date date,
  created_at timestamptz not null default now()
);

-- Safe to re-run against an existing database created from an earlier version of this file.
alter table public.games add column if not exists release_date date;

-- ---------- launch_events ----------
-- One row per play session. Created with status='started' when the user hits Launch,
-- then updated to status='ended' (with ended_at set) when the session is stopped.
-- Total playtime and "last played" are derived from these rows in the app layer.
create table if not exists public.launch_events (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid not null references public.games(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('started','ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- ---------- wishlist_items ----------
create table if not exists public.wishlist_items (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  release_date date,
  cover_url text,
  genre text,
  notes text,
  notify_on_release boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- store_listings ----------
-- A game a publisher has put up for sale in the Store. Distinct from `games`
-- (your personal installed library) — buying a listing creates a `store_purchases`
-- row, and once a purchase is marked 'paid' the buyer can add it to their own library.
create table if not exists public.store_listings (
  id uuid primary key default uuid_generate_v4(),
  publisher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  genre text,
  price_inr numeric(10,2) not null check (price_inr >= 0),
  cover_url text,
  screenshots jsonb not null default '[]', -- array of image URLs
  trailer_url text,
  release_date date,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.store_listings add column if not exists release_date date;

-- ---------- store_purchases ----------
-- One row per buy attempt. Created 'pending' when the buyer submits their UPI
-- transaction reference, then flipped to 'paid' or 'rejected' by the publisher
-- after they manually confirm the payment landed in their own UPI account.
create table if not exists public.store_purchases (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references public.store_listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  publisher_id uuid not null references public.profiles(id) on delete cascade,
  amount_inr numeric(10,2) not null,
  utr_reference text,
  status text not null default 'pending' check (status in ('pending','paid','rejected')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

-- ---------- friendships ----------
-- one row per pair; requester -> addressee, status tracks the relationship
create table if not exists public.friendships (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (requester_id, addressee_id)
);

-- ---------- messages ----------
create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('friend_request','friend_accept','message','system')),
  payload jsonb not null default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.launch_events enable row level security;
alter table public.friendships enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.store_listings enable row level security;
alter table public.store_purchases enable row level security;

-- profiles: anyone authenticated can read basic profile info (for search/public profiles),
-- but only the owner can update their own row.
drop policy if exists "profiles are readable by authenticated users" on public.profiles;
create policy "profiles are readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "users can update their own profile" on public.profiles;
create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

drop policy if exists "users can insert their own profile" on public.profiles;
create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- games: only the owner can see/manage their own library
drop policy if exists "users manage their own games" on public.games;
create policy "users manage their own games"
  on public.games for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- launch_events: only the owner can see/manage their own events
drop policy if exists "users manage their own launch events" on public.launch_events;
create policy "users manage their own launch events"
  on public.launch_events for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- wishlist_items: only the owner can see/manage their own wishlist
drop policy if exists "users manage their own wishlist" on public.wishlist_items;
create policy "users manage their own wishlist"
  on public.wishlist_items for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- store_listings: published listings are visible to everyone; a publisher can
-- always see and manage their own (including unpublished drafts).
drop policy if exists "published listings are visible to all authenticated users" on public.store_listings;
create policy "published listings are visible to all authenticated users"
  on public.store_listings for select
  to authenticated
  using (is_published = true or auth.uid() = publisher_id);

drop policy if exists "publishers manage their own listings" on public.store_listings;
create policy "publishers manage their own listings"
  on public.store_listings for insert
  to authenticated
  with check (auth.uid() = publisher_id);

drop policy if exists "publishers update their own listings" on public.store_listings;
create policy "publishers update their own listings"
  on public.store_listings for update
  to authenticated
  using (auth.uid() = publisher_id)
  with check (auth.uid() = publisher_id);

drop policy if exists "publishers delete their own listings" on public.store_listings;
create policy "publishers delete their own listings"
  on public.store_listings for delete
  to authenticated
  using (auth.uid() = publisher_id);

-- store_purchases: visible to the buyer and the publisher of that listing.
drop policy if exists "purchases visible to buyer and publisher" on public.store_purchases;
create policy "purchases visible to buyer and publisher"
  on public.store_purchases for select
  to authenticated
  using (auth.uid() = buyer_id or auth.uid() = publisher_id);

drop policy if exists "buyers create their own purchase requests" on public.store_purchases;
create policy "buyers create their own purchase requests"
  on public.store_purchases for insert
  to authenticated
  with check (auth.uid() = buyer_id);

drop policy if exists "publishers verify purchases of their own listings" on public.store_purchases;
create policy "publishers verify purchases of their own listings"
  on public.store_purchases for update
  to authenticated
  using (auth.uid() = publisher_id)
  with check (auth.uid() = publisher_id);

-- friendships: visible to either party; either party can update/create involving themselves
drop policy if exists "friendships visible to participants" on public.friendships;
create policy "friendships visible to participants"
  on public.friendships for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "users can create friend requests" on public.friendships;
create policy "users can create friend requests"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = requester_id);

drop policy if exists "participants can update friendship status" on public.friendships;
create policy "participants can update friendship status"
  on public.friendships for update
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "participants can delete friendship" on public.friendships;
create policy "participants can delete friendship"
  on public.friendships for delete
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- messages: only sender/recipient can see; only sender can insert as themselves
drop policy if exists "messages visible to participants" on public.messages;
create policy "messages visible to participants"
  on public.messages for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "users send messages as themselves" on public.messages;
create policy "users send messages as themselves"
  on public.messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "recipient can mark message read" on public.messages;
create policy "recipient can mark message read"
  on public.messages for update
  to authenticated
  using (auth.uid() = recipient_id or auth.uid() = sender_id);

-- notifications: only the target user can see/update their own
drop policy if exists "users see their own notifications" on public.notifications;
create policy "users see their own notifications"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users update their own notifications" on public.notifications;
create policy "users update their own notifications"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "system can insert notifications for any user" on public.notifications;
create policy "system can insert notifications for any user"
  on public.notifications for insert
  to authenticated
  with check (true);

-- ============================================================
-- Triggers
-- ============================================================

-- Auto-create a profile row when a new auth user signs up.
-- Username is passed in via the sign-up call's `options.data.username`.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep profile status/in-game name in sync when a launch_event is written.
create or replace function public.handle_launch_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  game_name text;
begin
  select name into game_name from public.games where id = new.game_id;

  if new.status = 'started' then
    update public.profiles
      set status = 'in_game', in_game_name = game_name
      where id = new.owner_id;
  elsif new.status = 'ended' then
    update public.profiles
      set status = 'online', in_game_name = null
      where id = new.owner_id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_launch_event on public.launch_events;
create trigger on_launch_event
  after insert or update of status on public.launch_events
  for each row execute procedure public.handle_launch_event();

-- ============================================================
-- Realtime
-- ============================================================
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.friendships;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.launch_events;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.wishlist_items;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.store_listings;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.store_purchases;
exception when duplicate_object then null;
end $$;

-- ============================================================
-- Storage buckets (run once — Supabase Storage)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('game-media', 'game-media', true)
on conflict (id) do nothing;

drop policy if exists "game media is publicly accessible" on storage.objects;
create policy "game media is publicly accessible"
  on storage.objects for select
  using (bucket_id = 'game-media');

drop policy if exists "users can upload their own game media" on storage.objects;
create policy "users can upload their own game media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'game-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar images are publicly accessible" on storage.objects;
create policy "avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "users can upload their own avatar" on storage.objects;
create policy "users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "cover art is publicly accessible" on storage.objects;
create policy "cover art is publicly accessible"
  on storage.objects for select
  using (bucket_id = 'covers');

drop policy if exists "users can upload their own cover art" on storage.objects;
create policy "users can upload their own cover art"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
