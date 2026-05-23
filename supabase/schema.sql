-- PlusOne schema v2 (overhaul, 2026-05-11)
-- Run in Supabase SQL editor. Drops existing app tables (no prod data).
-- Source of truth: Supabase migrations 20260518030334_v2_sparks_overhaul
-- + 20260518_v2_cleanup_legacy_and_pin_search_path (applied via MCP).

-- Legacy v1 tables + functions referenced dropped tables.
drop table if exists categories cascade;
drop table if exists dm_messages cascade;
drop table if exists dm_threads cascade;
drop table if exists post_comments cascade;
drop table if exists post_likes cascade;
drop table if exists posts cascade;
drop table if exists payments cascade;
drop table if exists boosts cascade;
drop table if exists sparks_ledger cascade;
drop table if exists reviews cascade;
drop table if exists invites cascade;
drop table if exists claims cascade;
drop table if exists messages cascade;
drop table if exists events cascade;
drop table if exists profiles cascade;
drop function if exists public.handle_claim_approved() cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.expire_old_events() cascade;

create extension if not exists citext;
create extension if not exists pgcrypto;

------------------------------------------------------------
-- profiles
------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle citext unique not null,
  display_name text not null,
  avatar_url text,
  bio text,
  city text,
  sparks_total integer not null default 0,
  graces_count integer not null default 0,
  aura_count integer not null default 0,
  echoes_count integer not null default 0,
  boost_until timestamptz,
  is_looking boolean not null default false,
  looking_event_id uuid,
  referral_code citext unique not null
    default lower(substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  referred_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_handle_idx on profiles (handle);
create index profiles_sparks_idx on profiles (sparks_total desc);
create index profiles_boost_idx on profiles (boost_until) where boost_until is not null;
create index profiles_looking_idx on profiles (is_looking) where is_looking;
create index profiles_referred_by_idx on profiles (referred_by) where referred_by is not null;

------------------------------------------------------------
-- events
------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles(id) on delete cascade,
  event_type text not null check (event_type in ('plus_one', 'host_paid')),
  title text not null,
  description text,
  plus_one_note text,
  category text,
  event_date date not null,
  event_time text,
  location_name text,
  location_address text,
  dress_code text,
  vibes text[] not null default '{}',
  gradient_index integer not null default 1,
  attendees_estimate integer not null default 0,
  is_paid boolean not null default false,
  payment_id uuid,
  status text not null default 'active'
    check (status in ('draft','active','filled','cancelled','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_host_idx on events (host_id);
create index events_status_idx on events (status);
create index events_date_idx on events (event_date);

alter table profiles
  add constraint profiles_looking_event_fk
  foreign key (looking_event_id) references events(id) on delete set null;

------------------------------------------------------------
-- invites
------------------------------------------------------------
create table invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  inviter_id uuid not null references profiles(id) on delete cascade,
  invitee_id uuid references profiles(id) on delete set null,
  -- 'requested' = invitee found a "looking" host on the feed and asked
  -- to be the +1 (inverse of 'offered').
  status text not null default 'offered'
    check (status in ('offered','requested','accepted','declined','attended','reviewed','cancelled')),
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invites_event_idx on invites (event_id);
create index invites_inviter_idx on invites (inviter_id);
create index invites_invitee_idx on invites (invitee_id);

------------------------------------------------------------
-- reviews (post-event endorsement)
------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null unique references invites(id) on delete cascade,
  reviewer_id uuid not null references profiles(id) on delete cascade,
  reviewee_id uuid not null references profiles(id) on delete cascade,
  sparks_awarded integer not null check (sparks_awarded between 0 and 100),
  gave_graces boolean not null default false,
  gave_aura boolean not null default false,
  gave_echoes boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create index reviews_reviewee_idx on reviews (reviewee_id);

------------------------------------------------------------
-- sparks ledger (append-only, drives sparks_total)
------------------------------------------------------------
create table sparks_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  delta integer not null,
  reason text not null check (reason in (
    'endorsement','community_post','community_like_received','community_comment',
    'boost_purchase','event_attended','event_hosted','admin_adjustment','referral'
  )),
  ref_id uuid,
  created_at timestamptz not null default now()
);

create index sparks_ledger_profile_idx on sparks_ledger (profile_id, created_at desc);

------------------------------------------------------------
-- boosts (paid: brighter particles + 3-day pin)
------------------------------------------------------------
create table boosts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  payment_id uuid,
  created_at timestamptz not null default now()
);

create index boosts_profile_idx on boosts (profile_id, ends_at desc);

------------------------------------------------------------
-- payments (Stripe or Apple IAP)
------------------------------------------------------------
create table payments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('event_post','boost')),
  amount_cents integer not null,
  currency text not null default 'usd',
  provider text not null check (provider in ('stripe','apple_iap','google_play')),
  provider_ref text,
  status text not null default 'pending'
    check (status in ('pending','succeeded','failed','refunded')),
  ref_event_id uuid references events(id) on delete set null,
  ref_boost_id uuid references boosts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_profile_idx on payments (profile_id, created_at desc);

------------------------------------------------------------
-- community: posts / likes / comments
------------------------------------------------------------
create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  image_url text,
  like_count integer not null default 0,
  comment_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index posts_created_idx on posts (created_at desc);
create index posts_author_idx on posts (author_id);

create table post_likes (
  post_id uuid not null references posts(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index post_comments_post_idx on post_comments (post_id, created_at);

------------------------------------------------------------
-- direct messages (1:1)
------------------------------------------------------------
create table dm_threads (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null references profiles(id) on delete cascade,
  user_b_id uuid not null references profiles(id) on delete cascade,
  last_message_at timestamptz default now(),
  created_at timestamptz not null default now(),
  constraint dm_threads_pair_uniq unique (user_a_id, user_b_id),
  constraint dm_threads_ordered check (user_a_id < user_b_id)
);

create index dm_threads_a_idx on dm_threads (user_a_id, last_message_at desc);
create index dm_threads_b_idx on dm_threads (user_b_id, last_message_at desc);

create table dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references dm_threads(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index dm_messages_thread_idx on dm_messages (thread_id, created_at);

------------------------------------------------------------
-- triggers (all functions pin search_path per Supabase lint 0011)
------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_set_updated_at before update on profiles
  for each row execute function public.set_updated_at();
create trigger events_set_updated_at   before update on events
  for each row execute function public.set_updated_at();
create trigger invites_set_updated_at  before update on invites
  for each row execute function public.set_updated_at();
create trigger payments_set_updated_at before update on payments
  for each row execute function public.set_updated_at();

create or replace function public.apply_sparks_delta()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  update public.profiles set sparks_total = sparks_total + new.delta where id = new.profile_id;
  return new;
end $$;

create trigger sparks_ledger_apply after insert on sparks_ledger
  for each row execute function public.apply_sparks_delta();

create or replace function public.bump_endorsement_counts()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  update public.profiles set
    graces_count = graces_count + case when new.gave_graces then 1 else 0 end,
    aura_count   = aura_count   + case when new.gave_aura   then 1 else 0 end,
    echoes_count = echoes_count + case when new.gave_echoes then 1 else 0 end
  where id = new.reviewee_id;
  return new;
end $$;

create trigger reviews_bump_counts after insert on reviews
  for each row execute function public.bump_endorsement_counts();

create or replace function public.post_like_counters()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.posts set like_count = like_count + 1 where id = new.post_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.posts set like_count = greatest(0, like_count - 1) where id = old.post_id;
    return old;
  end if;
  return null;
end $$;

create trigger post_likes_count_ins after insert on post_likes
  for each row execute function public.post_like_counters();
create trigger post_likes_count_del after delete on post_likes
  for each row execute function public.post_like_counters();

create or replace function public.post_comment_counters()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.posts set comment_count = greatest(0, comment_count - 1) where id = old.post_id;
    return old;
  end if;
  return null;
end $$;

create trigger post_comments_count_ins after insert on post_comments
  for each row execute function public.post_comment_counters();
create trigger post_comments_count_del after delete on post_comments
  for each row execute function public.post_comment_counters();

-- Referral system: auto-generate a code if missing, then award sparks
-- to both parties when a profile lands with a referred_by set.
create or replace function public.set_default_referral_code()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.referral_code is null then
    new.referral_code := lower(new.handle::text) || '_' || substr(md5(random()::text), 1, 5);
  end if;
  return new;
end $$;

create trigger profiles_default_referral_code
  before insert on profiles
  for each row execute function public.set_default_referral_code();

create or replace function public.handle_referral_join()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.referred_by is not null and new.referred_by <> new.id then
    insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
    values (new.referred_by, 50, 'referral', new.id);
    insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
    values (new.id, 25, 'referral', new.referred_by);
  end if;
  return new;
end $$;

create trigger profiles_referral_award
  after insert on profiles
  for each row execute function public.handle_referral_join();

-- Review trigger: on review insert, fan out sparks ledger entries
-- (endorsement, attendance, hosted bonus) and flip the invite to
-- status='reviewed' atomically.
create or replace function public.handle_review_award()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  endorsement_bonus int := 0;
  endorsement_total int := 0;
begin
  endorsement_bonus :=
    (case when new.gave_graces then 25 else 0 end) +
    (case when new.gave_aura   then 25 else 0 end) +
    (case when new.gave_echoes then 25 else 0 end);

  endorsement_total := coalesce(new.sparks_awarded, 0) + endorsement_bonus;

  if endorsement_total > 0 then
    insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
    values (new.reviewee_id, endorsement_total, 'endorsement', new.invite_id);
  end if;

  insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
  values (new.reviewee_id, 50, 'event_attended', new.invite_id);

  insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
  values (new.reviewer_id, 25, 'event_hosted', new.invite_id);

  update public.invites set status = 'reviewed' where id = new.invite_id;

  return new;
end $$;

create trigger reviews_award_sparks
  after insert on reviews
  for each row execute function public.handle_review_award();

-- Community engagement triggers
create or replace function public.handle_post_award()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
  values (new.author_id, 5, 'community_post', new.id);
  return new;
end $$;

create trigger posts_award_sparks
  after insert on posts
  for each row execute function public.handle_post_award();

create or replace function public.handle_like_award()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  author uuid;
begin
  select author_id into author from public.posts where id = new.post_id;
  if author is not null and author <> new.profile_id then
    insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
    values (author, 1, 'community_like_received', new.post_id);
  end if;
  return new;
end $$;

create trigger post_likes_award_sparks
  after insert on post_likes
  for each row execute function public.handle_like_award();

create or replace function public.handle_comment_award()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  insert into public.sparks_ledger (profile_id, delta, reason, ref_id)
  values (new.author_id, 2, 'community_comment', new.post_id);
  return new;
end $$;

create trigger post_comments_award_sparks
  after insert on post_comments
  for each row execute function public.handle_comment_award();

-- DM thread bump keeps last_message_at fresh for list ordering.
create or replace function public.bump_dm_thread()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  update public.dm_threads
  set last_message_at = now()
  where id = new.thread_id;
  return new;
end $$;

create trigger dm_messages_bump_thread
  after insert on dm_messages
  for each row execute function public.bump_dm_thread();

------------------------------------------------------------
-- row level security
------------------------------------------------------------
alter table profiles       enable row level security;
alter table events         enable row level security;
alter table invites        enable row level security;
alter table reviews        enable row level security;
alter table sparks_ledger  enable row level security;
alter table boosts         enable row level security;
alter table payments       enable row level security;
alter table posts          enable row level security;
alter table post_likes     enable row level security;
alter table post_comments  enable row level security;
alter table dm_threads     enable row level security;
alter table dm_messages    enable row level security;

-- profiles — readable by anyone (public profile pages, shareable URLs).
create policy profiles_read   on profiles for select to public using (true);
create policy profiles_insert on profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- events — readable by anyone (discoverable feed, public event pages).
create policy events_read   on events for select to public using (true);
create policy events_insert on events for insert to authenticated with check (host_id = auth.uid());
create policy events_update on events for update to authenticated using (host_id = auth.uid()) with check (host_id = auth.uid());

-- invites — only the inviter or invitee can see; private by design.
-- Insert path admits BOTH a host direct-inviting (inviter_id=me) AND
-- a requester self-creating a 'requested' row (invitee_id=me).
create policy invites_read   on invites for select to authenticated
  using (inviter_id = auth.uid() or invitee_id = auth.uid());
create policy invites_insert on invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    or (invitee_id = auth.uid() and status = 'requested')
  );
create policy invites_update on invites for update to authenticated
  using (inviter_id = auth.uid() or invitee_id = auth.uid())
  with check (inviter_id = auth.uid() or invitee_id = auth.uid());

-- reviews — readable by anyone (public endorsements live on profiles).
create policy reviews_read   on reviews for select to public using (true);
create policy reviews_insert on reviews for insert to authenticated with check (reviewer_id = auth.uid());

-- sparks_ledger / boosts / payments: owner read only; writes via server
create policy sparks_ledger_read on sparks_ledger for select to authenticated using (profile_id = auth.uid());
create policy boosts_read        on boosts        for select to authenticated using (profile_id = auth.uid());
create policy payments_read      on payments      for select to authenticated using (profile_id = auth.uid());

-- posts
create policy posts_read   on posts for select to public using (true);
create policy posts_insert on posts for insert to authenticated with check (author_id = auth.uid());
create policy posts_update on posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy posts_delete on posts for delete to authenticated using (author_id = auth.uid());

-- post_likes — public read so the heart count visible to anon visitors.
create policy post_likes_read   on post_likes for select to public using (true);
create policy post_likes_insert on post_likes for insert to authenticated with check (profile_id = auth.uid());
create policy post_likes_delete on post_likes for delete to authenticated using (profile_id = auth.uid());

-- post_comments — public read; writes still auth-gated.
create policy post_comments_read   on post_comments for select to public using (true);
create policy post_comments_insert on post_comments for insert to authenticated with check (author_id = auth.uid());
create policy post_comments_delete on post_comments for delete to authenticated using (author_id = auth.uid());

-- dm
create policy dm_threads_read   on dm_threads for select to authenticated
  using (user_a_id = auth.uid() or user_b_id = auth.uid());
create policy dm_threads_insert on dm_threads for insert to authenticated
  with check (user_a_id = auth.uid() or user_b_id = auth.uid());

create policy dm_messages_read on dm_messages for select to authenticated
  using (exists (select 1 from dm_threads t where t.id = thread_id and (t.user_a_id = auth.uid() or t.user_b_id = auth.uid())));
create policy dm_messages_insert on dm_messages for insert to authenticated
  with check (sender_id = auth.uid() and exists (
    select 1 from dm_threads t where t.id = thread_id and (t.user_a_id = auth.uid() or t.user_b_id = auth.uid())
  ));
