-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Pokemon cache table
create table if not exists public.pokemon_cache (
  id integer primary key,
  name text not null,
  types text[] not null,
  generation integer not null,
  region text not null,
  height integer not null,
  weight integer not null,
  stats jsonb not null,
  evolution_chain_id integer not null,
  evolution_stage integer not null,
  abilities text[] not null,
  hidden_ability text,
  sprite_url text,
  color text not null,
  is_legendary boolean not null default false,
  is_mythical boolean not null default false,
  cached_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Puzzles table
create table if not exists public.puzzles (
  id uuid primary key default uuid_generate_v4(),
  date date not null,
  grid_size text not null check (grid_size in ('2x2', '3x3', '4x4')),
  constraints jsonb not null,
  solution integer[][] not null,
  created_by uuid references auth.users(id),
  is_daily boolean not null default false,
  validation_status text not null default 'pending' check (validation_status in ('valid', 'invalid', 'pending')),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Game sessions table
create table if not exists public.game_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) not null,
  puzzle_id uuid references public.puzzles(id) not null,
  guesses jsonb not null default '[]',
  start_time timestamp with time zone not null default now(),
  completion_time timestamp with time zone,
  is_completed boolean not null default false,
  final_score jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- User profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  username text unique,
  total_puzzles_completed integer not null default 0,
  best_score_2x2 jsonb,
  best_score_3x3 jsonb,
  best_score_4x4 jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Indexes for performance
create index if not exists idx_pokemon_cache_name on public.pokemon_cache(name);
create index if not exists idx_pokemon_cache_types on public.pokemon_cache using gin(types);
create index if not exists idx_pokemon_cache_generation on public.pokemon_cache(generation);
create index if not exists idx_pokemon_cache_region on public.pokemon_cache(region);
create index if not exists idx_puzzles_date on public.puzzles(date);
create index if not exists idx_puzzles_daily on public.puzzles(is_daily);
create index if not exists idx_game_sessions_user on public.game_sessions(user_id);
create index if not exists idx_game_sessions_puzzle on public.game_sessions(puzzle_id);

-- Row Level Security (RLS)
alter table public.pokemon_cache enable row level security;
alter table public.puzzles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.profiles enable row level security;

-- RLS Policies

-- Pokemon cache: readable by everyone
create policy "Pokemon cache is readable by everyone" on public.pokemon_cache
  for select using (true);

-- Pokemon cache: writable by authenticated users (for caching)
create policy "Pokemon cache is writable by authenticated users" on public.pokemon_cache
  for all using (auth.role() = 'authenticated');

-- Puzzles: readable by everyone
create policy "Puzzles are readable by everyone" on public.puzzles
  for select using (true);

-- Puzzles: writable by authenticated users
create policy "Puzzles are writable by authenticated users" on public.puzzles
  for insert with check (auth.role() = 'authenticated');

-- Game sessions: users can only access their own sessions
create policy "Users can view their own game sessions" on public.game_sessions
  for select using (auth.uid() = user_id);

create policy "Users can insert their own game sessions" on public.game_sessions
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own game sessions" on public.game_sessions
  for update using (auth.uid() = user_id);

-- Profiles: users can view and update their own profile
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Function to handle user profile creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create profile on user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at
create trigger handle_pokemon_cache_updated_at before update on public.pokemon_cache
  for each row execute procedure public.handle_updated_at();

create trigger handle_puzzles_updated_at before update on public.puzzles
  for each row execute procedure public.handle_updated_at();

create trigger handle_game_sessions_updated_at before update on public.game_sessions
  for each row execute procedure public.handle_updated_at();

create trigger handle_profiles_updated_at before update on public.profiles
  for each row execute procedure public.handle_updated_at();