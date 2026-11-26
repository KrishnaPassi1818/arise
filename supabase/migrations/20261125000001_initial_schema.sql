-- ARISE 1.0.0 Initial Schema & Row-Level Security
create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  hunter_name text not null check (char_length(hunter_name) between 2 and 32),
  role text not null check (role in ('student', 'general', 'custom')),
  timezone text not null default 'UTC',
  week_start int not null default 1 check (week_start between 0 and 6),
  rest_days int[] not null default '{0}',
  penalties_enabled boolean not null default true,
  daily_quest_load int not null default 4 check (daily_quest_load between 2 and 8),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Hunter Stats
create table if not exists public.hunter_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  level int not null default 1 check (level >= 1),
  total_xp int not null default 0 check (total_xp >= 0),
  gold int not null default 0 check (gold >= 0),
  rank text not null default 'E' check (rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  strength int not null default 1 check (strength >= 1),
  vitality int not null default 1 check (vitality >= 1),
  intelligence int not null default 1 check (intelligence >= 1),
  discipline int not null default 1 check (discipline >= 1),
  sense int not null default 1 check (sense >= 1),
  current_streak int not null default 0 check (current_streak >= 0),
  longest_streak int not null default 0 check (longest_streak >= 0),
  last_active_date date,
  updated_at timestamptz not null default now()
);

-- 3. Quests
create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '',
  category text not null check (category in ('study', 'fitness', 'health', 'career', 'personal', 'custom')),
  difficulty text not null check (difficulty in ('small', 'medium', 'large', 'major')),
  recurrence text not null check (recurrence in ('daily', 'weekly', 'once')),
  estimated_minutes int not null default 25 check (estimated_minutes between 5 and 360),
  target_attribute text not null check (target_attribute in ('strength', 'vitality', 'intelligence', 'discipline', 'sense')),
  is_template boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Quest Instances
create table if not exists public.quest_instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id uuid not null references public.quests(id) on delete cascade,
  scheduled_date date not null,
  status text not null default 'available' check (status in ('available', 'active', 'completed', 'skipped', 'expired')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, quest_id, scheduled_date)
);

-- 5. Quest Completions
create table if not exists public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  instance_id uuid not null references public.quest_instances(id) on delete cascade,
  idempotency_key text not null,
  client_event_at timestamptz not null,
  completed_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

-- 6. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  notes text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category text not null default 'personal' check (category in ('study', 'fitness', 'health', 'career', 'personal', 'custom')),
  estimated_minutes int not null default 20 check (estimated_minutes between 5 and 360),
  due_date date,
  status text not null default 'todo' check (status in ('todo', 'completed', 'archived')),
  reward_claimed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 7. Focus Sessions
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Deep Work',
  target_minutes int not null check (target_minutes between 5 and 180),
  break_minutes int not null default 5 check (break_minutes between 0 and 60),
  status text not null default 'running' check (status in ('running', 'paused', 'completed', 'cancelled')),
  started_at timestamptz not null,
  paused_at timestamptz,
  total_paused_ms bigint not null default 0 check (total_paused_ms >= 0),
  ended_at timestamptz,
  actual_minutes int not null default 0 check (actual_minutes >= 0),
  linked_task_id uuid references public.tasks(id) on delete set null,
  linked_quest_id uuid references public.quest_instances(id) on delete set null,
  reward_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Boss Catalog
create table if not exists public.bosses (
  id uuid primary key,
  slug text not null unique,
  name text not null,
  title text not null,
  description text not null,
  rank_gate text not null check (rank_gate in ('E', 'D', 'C', 'B', 'A', 'S')),
  next_rank text not null check (next_rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  min_level int not null check (min_level >= 1),
  required_attributes jsonb not null default '{}'::jsonb,
  min_streak_days int not null default 0,
  challenges jsonb not null default '[]'::jsonb,
  xp_reward int not null check (xp_reward >= 0),
  gold_reward int not null check (gold_reward >= 0),
  sort_order int not null
);

-- 9. Hunter Bosses
create table if not exists public.hunter_bosses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  boss_id uuid not null references public.bosses(id) on delete cascade,
  status text not null default 'locked' check (status in ('locked', 'available', 'in_progress', 'defeated')),
  checklist_progress jsonb not null default '{}'::jsonb,
  defeated_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, boss_id)
);

-- 10. Store Catalog
create table if not exists public.inventory_items (
  id uuid primary key,
  slug text not null unique,
  name text not null,
  description text not null,
  slot text not null check (slot in ('weapon', 'armor', 'accessory', 'rune')),
  rarity text not null check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  price_gold int not null check (price_gold >= 0),
  xp_bonus_pct numeric(4,2) not null default 0 check (xp_bonus_pct >= 0 and xp_bonus_pct <= 0.25),
  gold_bonus_pct numeric(4,2) not null default 0 check (gold_bonus_pct >= 0 and gold_bonus_pct <= 0.25),
  attribute_bonus jsonb not null default '{}'::jsonb
);

-- 11. User Inventory
create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  equipped boolean not null default false,
  purchased_at timestamptz not null default now(),
  unique (user_id, item_id)
);

-- 12. Append-Only Reward Ledger
create table if not exists public.reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('quest', 'task', 'focus_session', 'boss', 'admin_adjustment')),
  source_id text not null,
  idempotency_key text not null,
  xp_delta int not null,
  gold_delta int not null,
  attribute_deltas jsonb not null default '{}'::jsonb,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

-- 13. Streak Records
create table if not exists public.streak_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  quests_completed int not null default 0 check (quests_completed >= 0),
  is_rest_day boolean not null default false,
  streak_preserved boolean not null default true,
  unique (user_id, activity_date)
);

-- 14. Notification Preferences
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  quest_reminders_enabled boolean not null default true,
  focus_completion_enabled boolean not null default true,
  reminder_hour int not null default 9 check (reminder_hour between 0 and 23),
  reminder_minute int not null default 0 check (reminder_minute between 0 and 59),
  quiet_hours_start int not null default 22 check (quiet_hours_start between 0 and 23),
  quiet_hours_end int not null default 7 check (quiet_hours_end between 0 and 23),
  haptics_enabled boolean not null default true,
  reduced_motion boolean not null default false,
  theme_mode text not null default 'dark' check (theme_mode in ('dark', 'light'))
);

-- 15. Sync Operations
create table if not exists public.sync_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  operation_type text not null,
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text not null,
  status text not null default 'synced',
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

-- Indexes
create index if not exists idx_quest_instances_user_date on public.quest_instances(user_id, scheduled_date);
create index if not exists idx_quest_instances_user_status on public.quest_instances(user_id, status);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status) where deleted_at is null;
create index if not exists idx_reward_ledger_user_created on public.reward_ledger(user_id, created_at desc);
create index if not exists idx_focus_sessions_user_created on public.focus_sessions(user_id, created_at desc);

-- Helper for RLS ownership check
create or replace function public.is_profile_owner(target_profile_id uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = target_profile_id and p.auth_user_id = auth.uid()
  );
$$;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.hunter_stats enable row level security;
alter table public.quests enable row level security;
alter table public.quest_instances enable row level security;
alter table public.quest_completions enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.bosses enable row level security;
alter table public.hunter_bosses enable row level security;
alter table public.inventory_items enable row level security;
alter table public.user_inventory enable row level security;
alter table public.reward_ledger enable row level security;
alter table public.streak_records enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.sync_operations enable row level security;

-- Policies
create policy "profiles_own_all" on public.profiles
  for all using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

create policy "hunter_stats_own_all" on public.hunter_stats
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "quests_own_or_template" on public.quests
  for select using (is_template = true or public.is_profile_owner(user_id));
create policy "quests_own_write" on public.quests
  for insert with check (public.is_profile_owner(user_id));
create policy "quests_own_update" on public.quests
  for update using (public.is_profile_owner(user_id));
create policy "quests_own_delete" on public.quests
  for delete using (public.is_profile_owner(user_id));

create policy "quest_instances_own_all" on public.quest_instances
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "quest_completions_own_all" on public.quest_completions
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "tasks_own_all" on public.tasks
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "focus_sessions_own_all" on public.focus_sessions
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "bosses_read_all" on public.bosses
  for select using (true);

create policy "hunter_bosses_own_all" on public.hunter_bosses
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "inventory_items_read_all" on public.inventory_items
  for select using (true);

create policy "user_inventory_own_all" on public.user_inventory
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "reward_ledger_own_read" on public.reward_ledger
  for select using (public.is_profile_owner(user_id));

create policy "streak_records_own_all" on public.streak_records
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "notification_prefs_own_all" on public.notification_preferences
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));

create policy "sync_operations_own_all" on public.sync_operations
  for all using (public.is_profile_owner(user_id)) with check (public.is_profile_owner(user_id));
