-- ============================================================
-- SkillStore Database Schema
-- BuildwithAiGiri MVP #4 | IntelliForge AI
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  github_username text,
  full_name text,
  avatar_url text,
  tier text not null default 'free' check (tier in ('free', 'pro', 'enterprise')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  api_key text unique default encode(gen_random_bytes(24), 'hex'),
  daily_calls_count integer not null default 0,
  daily_calls_reset_at timestamptz not null default now(),
  skills_submitted_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- SKILLS
-- ============================================================
create table public.skills (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  slug text unique not null,
  description text not null,
  category text not null,
  tags text[] not null default '{}',
  skill_md text not null,
  github_url text,
  is_public boolean not null default true,
  version text not null default '1.0.0',
  install_count integer not null default 0,
  view_count integer not null default 0,
  upvotes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- SKILL VERSIONS (Pro/Enterprise)
-- ============================================================
create table public.skill_versions (
  id uuid primary key default uuid_generate_v4(),
  skill_id uuid references public.skills(id) on delete cascade not null,
  version text not null,
  skill_md text not null,
  changelog text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- API USAGE LOG
-- ============================================================
create table public.api_usage (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade,
  tool_name text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- UPVOTES (prevent duplicates)
-- ============================================================
create table public.skill_upvotes (
  user_id uuid references public.profiles(id) on delete cascade,
  skill_id uuid references public.skills(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index on public.skills(category);
create index on public.skills(owner_id);
create index on public.skills(is_public);
create index on public.skills(install_count desc);
create index on public.skills(created_at desc);
create index on public.skills(slug);
create index on public.api_usage(user_id, created_at);
create index on public.profiles(api_key);
create index on public.profiles(stripe_customer_id);
create index on public.profiles(stripe_subscription_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.skill_versions enable row level security;
alter table public.api_usage enable row level security;
alter table public.skill_upvotes enable row level security;

-- Profiles: users see only their own
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Skills: public skills visible to all, private only to owner
create policy "Public skills visible to all"
  on public.skills for select
  using (is_public = true or auth.uid() = owner_id);

create policy "Users can insert own skills"
  on public.skills for insert
  with check (auth.uid() = owner_id);

create policy "Users can update own skills"
  on public.skills for update
  using (auth.uid() = owner_id);

create policy "Users can delete own skills"
  on public.skills for delete
  using (auth.uid() = owner_id);

-- Skill versions: visible to skill owner
create policy "Skill versions visible to owner"
  on public.skill_versions for select
  using (
    exists (
      select 1 from public.skills
      where skills.id = skill_versions.skill_id
        and (skills.is_public = true or skills.owner_id = auth.uid())
    )
  );

create policy "Owners can insert skill versions"
  on public.skill_versions for insert
  with check (
    exists (
      select 1 from public.skills
      where skills.id = skill_versions.skill_id
        and skills.owner_id = auth.uid()
    )
  );

-- API usage: users see only their own
create policy "Users can read own api usage"
  on public.api_usage for select
  using (auth.uid() = user_id);

-- Upvotes
create policy "Users can see all upvotes"
  on public.skill_upvotes for select
  using (true);

create policy "Users can insert own upvotes"
  on public.skill_upvotes for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own upvotes"
  on public.skill_upvotes for delete
  using (auth.uid() = user_id);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger skills_updated_at
  before update on public.skills
  for each row execute function public.handle_updated_at();

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Create profile on user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, github_username, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'user_name',
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Increment install count when a skill is installed (called from API)
create or replace function public.increment_install_count(skill_id uuid)
returns void as $$
begin
  update public.skills
  set install_count = install_count + 1
  where id = skill_id;
end;
$$ language plpgsql security definer;

-- Toggle upvote
create or replace function public.toggle_upvote(p_skill_id uuid, p_user_id uuid)
returns boolean as $$
declare
  already_upvoted boolean;
begin
  select exists(
    select 1 from public.skill_upvotes
    where skill_id = p_skill_id and user_id = p_user_id
  ) into already_upvoted;

  if already_upvoted then
    delete from public.skill_upvotes
    where skill_id = p_skill_id and user_id = p_user_id;
    update public.skills set upvotes = greatest(0, upvotes - 1) where id = p_skill_id;
    return false;
  else
    insert into public.skill_upvotes (skill_id, user_id) values (p_skill_id, p_user_id);
    update public.skills set upvotes = upvotes + 1 where id = p_skill_id;
    return true;
  end if;
end;
$$ language plpgsql security definer;

-- ============================================================
-- SEED DATA (sample categories / initial skills)
-- ============================================================
-- Uncomment to seed sample data after running schema:
-- insert into public.profiles (id, full_name, tier, api_key) ...
