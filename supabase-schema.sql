-- Formula 1 Database - Supabase Schema
-- Run this SQL in your Supabase project's SQL Editor.
-- Requires: Supabase Auth enabled (for proper RLS).

----------------------------------------------------------------
-- 1. USER ROLES (links auth.users to app-level roles)
----------------------------------------------------------------
create table if not exists user_roles (
  id uuid primary key references auth.users(id),
  email text,
  role text not null default 'visitor' check (role in ('admin', 'visitor')),
  created_at timestamptz not null default now()
);

alter table user_roles enable row level security;

-- Everyone can read their own role
drop policy if exists "Users can read own role" on user_roles;
create policy "Users can read own role"
  on user_roles for select
  using (auth.uid() = id);

-- Allow inserting own role during signup (anon)
drop policy if exists "Users can insert own role during signup" on user_roles;
create policy "Users can insert own role during signup"
  on user_roles for insert
  with check (auth.uid() = id);

-- Only existing admins can update roles
drop policy if exists "Only admins can update roles" on user_roles;
create policy "Only admins can update roles"
  on user_roles for update
  using (exists (select 1 from user_roles where id = auth.uid() and role = 'admin'));

-- Auto-create user_roles row on signup (trigger)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_roles (id, email, role)
  values (new.id, new.email, 'visitor');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

----------------------------------------------------------------
-- 2. HELPER FUNCTION for RLS policies
----------------------------------------------------------------
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from public.user_roles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql stable;

----------------------------------------------------------------
-- 3. DATA TABLES
----------------------------------------------------------------

-- DRIVERS
create table if not exists drivers (
  id text primary key,
  "givenName" text not null,
  "familyName" text not null,
  code text not null,
  "permanentNumber" text not null default '0',
  nationality text not null,
  "dateOfBirth" text not null default '1990-01-01',
  biography text not null default '',
  "imageUrl" text not null default '',
  "imageUrlOdd" text default '',
  "imageUrlEven" text default '',
  "bannerUrl" text default '',
  "numberLogoUrl" text default '',
  featured boolean not null default false,
  wins integer not null default 0,
  podiums integer not null default 0,
  poles integer not null default 0,
  championships integer not null default 0,
  points integer not null default 0,
  position integer
);

alter table drivers add column if not exists "numberLogoUrl" text default '';

alter table drivers enable row level security;

drop policy if exists "Public read drivers" on drivers;
create policy "Public read drivers"
  on drivers for select
  using (true);

drop policy if exists "Admin insert drivers" on drivers;
create policy "Admin insert drivers"
  on drivers for insert
  with check (public.is_admin());

drop policy if exists "Admin update drivers" on drivers;
create policy "Admin update drivers"
  on drivers for update
  using (public.is_admin());

drop policy if exists "Admin delete drivers" on drivers;
create policy "Admin delete drivers"
  on drivers for delete
  using (public.is_admin());

-- CONSTRUCTORS
create table if not exists constructors (
  id text primary key,
  name text not null,
  nationality text not null,
  biography text not null default '',
  "imageUrl" text not null default '',
  "logoUrl" text not null default '',
  "bannerUrl" text default '',
  "colorCode" text not null default '#EF1A2D',
  featured boolean not null default false,
  wins integer not null default 0,
  poles integer default 0,
  championships integer not null default 0,
  points integer not null default 0,
  position integer
);

alter table constructors enable row level security;

drop policy if exists "Public read constructors" on constructors;
create policy "Public read constructors"
  on constructors for select
  using (true);

drop policy if exists "Admin insert constructors" on constructors;
create policy "Admin insert constructors"
  on constructors for insert
  with check (public.is_admin());

drop policy if exists "Admin update constructors" on constructors;
create policy "Admin update constructors"
  on constructors for update
  using (public.is_admin());

drop policy if exists "Admin delete constructors" on constructors;
create policy "Admin delete constructors"
  on constructors for delete
  using (public.is_admin());

-- CIRCUITS
create table if not exists circuits (
  id text primary key,
  name text not null,
  locality text not null,
  country text not null,
  "lengthKm" double precision not null default 5.0,
  turns integer not null default 12,
  "lapRecordTime" text not null default '',
  "lapRecordHolder" text not null default '',
  "lapRecordYear" text not null default '',
  "imageUrl" text not null default '',
  "mapSvg" text default '',
  biography text not null default '',
  featured boolean not null default false
);

alter table circuits enable row level security;

drop policy if exists "Public read circuits" on circuits;
create policy "Public read circuits"
  on circuits for select
  using (true);

drop policy if exists "Admin insert circuits" on circuits;
create policy "Admin insert circuits"
  on circuits for insert
  with check (public.is_admin());

drop policy if exists "Admin update circuits" on circuits;
create policy "Admin update circuits"
  on circuits for update
  using (public.is_admin());

drop policy if exists "Admin delete circuits" on circuits;
create policy "Admin delete circuits"
  on circuits for delete
  using (public.is_admin());

-- RACES
create table if not exists races (
  id text primary key,
  season integer not null,
  round integer not null,
  name text not null,
  "circuitId" text not null references circuits(id),
  date text not null,
  time text not null default '14:00:00Z',
  schedule jsonb not null default '{}',
  featured boolean not null default false,
  status text not null default 'upcoming' check (status in ('upcoming', 'completed'))
);

alter table races enable row level security;

drop policy if exists "Public read races" on races;
create policy "Public read races"
  on races for select
  using (true);

drop policy if exists "Admin insert races" on races;
create policy "Admin insert races"
  on races for insert
  with check (public.is_admin());

drop policy if exists "Admin update races" on races;
create policy "Admin update races"
  on races for update
  using (public.is_admin());

drop policy if exists "Admin delete races" on races;
create policy "Admin delete races"
  on races for delete
  using (public.is_admin());

-- RACE RESULTS
create table if not exists results (
  id text primary key,
  "raceId" text not null references races(id),
  "driverId" text not null references drivers(id),
  "constructorId" text not null references constructors(id),
  grid integer not null default 0,
  position integer not null default 999,
  "positionText" text not null default '',
  points double precision not null default 0,
  time text default '',
  status text not null default 'Finished',
  "fastestLapRank" integer,
  "fastestLapTime" text,
  "fastestLapSpeed" text
);

alter table results enable row level security;

drop policy if exists "Public read results" on results;
create policy "Public read results"
  on results for select
  using (true);

drop policy if exists "Admin insert results" on results;
create policy "Admin insert results"
  on results for insert
  with check (public.is_admin());

drop policy if exists "Admin update results" on results;
create policy "Admin update results"
  on results for update
  using (public.is_admin());

drop policy if exists "Admin delete results" on results;
create policy "Admin delete results"
  on results for delete
  using (public.is_admin());

-- SPRINT RESULTS
create table if not exists sprint_results (
  id text primary key,
  "raceId" text not null references races(id),
  "driverId" text not null references drivers(id),
  "constructorId" text not null references constructors(id),
  grid integer not null default 0,
  position integer not null default 999,
  "positionText" text not null default '',
  points double precision not null default 0,
  time text default '',
  status text not null default 'Finished'
);

alter table sprint_results enable row level security;

drop policy if exists "Public read sprint_results" on sprint_results;
create policy "Public read sprint_results"
  on sprint_results for select
  using (true);

drop policy if exists "Admin insert sprint_results" on sprint_results;
create policy "Admin insert sprint_results"
  on sprint_results for insert
  with check (public.is_admin());

drop policy if exists "Admin update sprint_results" on sprint_results;
create policy "Admin update sprint_results"
  on sprint_results for update
  using (public.is_admin());

drop policy if exists "Admin delete sprint_results" on sprint_results;
create policy "Admin delete sprint_results"
  on sprint_results for delete
  using (public.is_admin());

-- QUALIFYING RESULTS
create table if not exists qualifying (
  id text primary key,
  "raceId" text not null references races(id),
  "driverId" text not null references drivers(id),
  "constructorId" text not null references constructors(id),
  position integer not null default 0,
  q1 text default '',
  q2 text default '',
  q3 text default ''
);

alter table qualifying enable row level security;

drop policy if exists "Public read qualifying" on qualifying;
create policy "Public read qualifying"
  on qualifying for select
  using (true);

drop policy if exists "Admin insert qualifying" on qualifying;
create policy "Admin insert qualifying"
  on qualifying for insert
  with check (public.is_admin());

drop policy if exists "Admin update qualifying" on qualifying;
create policy "Admin update qualifying"
  on qualifying for update
  using (public.is_admin());

drop policy if exists "Admin delete qualifying" on qualifying;
create policy "Admin delete qualifying"
  on qualifying for delete
  using (public.is_admin());

-- HERO BANNERS
create table if not exists hero_banners (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  "imageUrl" text not null default '',
  "linkUrl" text not null default '',
  "isActive" boolean not null default true
);

alter table hero_banners enable row level security;

drop policy if exists "Public read hero_banners" on hero_banners;
create policy "Public read hero_banners"
  on hero_banners for select
  using (true);

drop policy if exists "Admin insert hero_banners" on hero_banners;
create policy "Admin insert hero_banners"
  on hero_banners for insert
  with check (public.is_admin());

drop policy if exists "Admin update hero_banners" on hero_banners;
create policy "Admin update hero_banners"
  on hero_banners for update
  using (public.is_admin());

drop policy if exists "Admin delete hero_banners" on hero_banners;
create policy "Admin delete hero_banners"
  on hero_banners for delete
  using (public.is_admin());

----------------------------------------------------------------
-- 4. GRANT TABLE ACCESS TO SUPABASE ROLES
-- Required so anon (public) can read and authenticated users can write.
-- RLS policies still enforce row-level restrictions.
----------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;

----------------------------------------------------------------
-- 5. INDEXES
----------------------------------------------------------------
create index if not exists idx_drivers_points on drivers(points desc);
create index if not exists idx_constructors_points on constructors(points desc);
create index if not exists idx_races_round on races(round asc);
create index if not exists idx_results_raceid on results("raceId");
create index if not exists idx_results_driverid on results("driverId");
create index if not exists idx_results_constructorid on results("constructorId");

---------------------------------------------------------------
-- 5b. OPENF1 TABLES
---------------------------------------------------------------

-- OpenF1 Sessions (maps OpenF1 session_key to our races)
create table if not exists openf1_sessions (
  session_key integer primary key,
  meeting_key integer not null,
  race_id text not null references races(id),
  session_name text not null,
  session_type text not null,
  date_start timestamptz,
  date_end timestamptz,
  gmt_offset text default '',
  location text default ''
);

alter table openf1_sessions enable row level security;

drop policy if exists "Public read openf1_sessions" on openf1_sessions;
create policy "Public read openf1_sessions"
  on openf1_sessions for select
  using (true);

drop policy if exists "Admin insert openf1_sessions" on openf1_sessions;
create policy "Admin insert openf1_sessions"
  on openf1_sessions for insert
  with check (public.is_admin());

drop policy if exists "Admin update openf1_sessions" on openf1_sessions;
create policy "Admin update openf1_sessions"
  on openf1_sessions for update
  using (public.is_admin());

drop policy if exists "Admin delete openf1_sessions" on openf1_sessions;
create policy "Admin delete openf1_sessions"
  on openf1_sessions for delete
  using (public.is_admin());

-- OpenF1 Stints (tire compounds)
create table if not exists openf1_stints (
  id text primary key,
  session_key integer not null references openf1_sessions(session_key),
  driver_number integer not null,
  driver_id text,
  stint_number integer not null,
  lap_start integer not null,
  lap_end integer not null,
  compound text not null,
  tire_age integer not null default 0
);

alter table openf1_stints enable row level security;

drop policy if exists "Public read openf1_stints" on openf1_stints;
create policy "Public read openf1_stints"
  on openf1_stints for select
  using (true);

drop policy if exists "Admin insert openf1_stints" on openf1_stints;
create policy "Admin insert openf1_stints"
  on openf1_stints for insert
  with check (public.is_admin());

drop policy if exists "Admin delete openf1_stints" on openf1_stints;
create policy "Admin delete openf1_stints"
  on openf1_stints for delete
  using (public.is_admin());

-- OpenF1 Weather
create table if not exists openf1_weather (
  id text primary key,
  session_key integer not null references openf1_sessions(session_key),
  date timestamptz not null,
  air_temperature double precision,
  track_temperature double precision,
  humidity double precision,
  rainfall boolean default false,
  wind_speed double precision,
  wind_direction integer
);

alter table openf1_weather enable row level security;

drop policy if exists "Public read openf1_weather" on openf1_weather;
create policy "Public read openf1_weather"
  on openf1_weather for select
  using (true);

drop policy if exists "Admin insert openf1_weather" on openf1_weather;
create policy "Admin insert openf1_weather"
  on openf1_weather for insert
  with check (public.is_admin());

drop policy if exists "Admin delete openf1_weather" on openf1_weather;
create policy "Admin delete openf1_weather"
  on openf1_weather for delete
  using (public.is_admin());

-- OpenF1 Laps (with sector times)
create table if not exists openf1_laps (
  id text primary key,
  session_key integer not null references openf1_sessions(session_key),
  driver_number integer not null,
  driver_id text,
  lap_number integer not null,
  lap_time double precision,
  sector_1_time double precision,
  sector_2_time double precision,
  sector_3_time double precision,
  compound text default '',
  is_pit_out_lap boolean default false
);

alter table openf1_laps enable row level security;

drop policy if exists "Public read openf1_laps" on openf1_laps;
create policy "Public read openf1_laps"
  on openf1_laps for select
  using (true);

drop policy if exists "Admin insert openf1_laps" on openf1_laps;
create policy "Admin insert openf1_laps"
  on openf1_laps for insert
  with check (public.is_admin());

drop policy if exists "Admin delete openf1_laps" on openf1_laps;
create policy "Admin delete openf1_laps"
  on openf1_laps for delete
  using (public.is_admin());

-- OpenF1 Team Radio
create table if not exists openf1_team_radio (
  id text primary key,
  session_key integer not null references openf1_sessions(session_key),
  driver_number integer not null,
  driver_id text,
  date timestamptz not null,
  lap_number integer,
  transcript text not null,
  url text default ''
);

alter table openf1_team_radio enable row level security;

drop policy if exists "Public read openf1_team_radio" on openf1_team_radio;
create policy "Public read openf1_team_radio"
  on openf1_team_radio for select
  using (true);

drop policy if exists "Admin insert openf1_team_radio" on openf1_team_radio;
create policy "Admin insert openf1_team_radio"
  on openf1_team_radio for insert
  with check (public.is_admin());

drop policy if exists "Admin delete openf1_team_radio" on openf1_team_radio;
create policy "Admin delete openf1_team_radio"
  on openf1_team_radio for delete
  using (public.is_admin());

-- Indexes for OpenF1 tables
create index if not exists idx_openf1_stints_session on openf1_stints(session_key);
create index if not exists idx_openf1_stints_driver on openf1_stints(driver_number);
create index if not exists idx_openf1_weather_session on openf1_weather(session_key);
create index if not exists idx_openf1_laps_session on openf1_laps(session_key);
create index if not exists idx_openf1_laps_driver on openf1_laps(driver_number);
create index if not exists idx_openf1_radio_session on openf1_team_radio(session_key);
create index if not exists idx_openf1_radio_driver on openf1_team_radio(driver_number);
create index if not exists idx_openf1_sessions_race on openf1_sessions(race_id);

----------------------------------------------------------------
-- 6. SEED FIRST ADMIN (run manually after creating your user)
-- Replace the UUID below with your auth.users id after signup:
----------------------------------------------------------------
-- update public.user_roles
-- set role = 'admin'
-- where id = 'REPLACE-WITH-YOUR-AUTH-USER-UUID';

---------------------------------------------------------------
-- 7. STORAGE BUCKET for image uploads
-- Run this in Supabase SQL Editor to create the bucket and policies.
---------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

-- Allow public read access to images
drop policy if exists "Public read images" on storage.objects;
create policy "Public read images"
  on storage.objects for select
  using (bucket_id = 'images');

-- Allow authenticated admins to upload/update/delete images
drop policy if exists "Admin insert images" on storage.objects;
create policy "Admin insert images"
  on storage.objects for insert
  with check (
    bucket_id = 'images'
    and (select public.is_admin())
  );

drop policy if exists "Admin update images" on storage.objects;
create policy "Admin update images"
  on storage.objects for update
  using (
    bucket_id = 'images'
    and (select public.is_admin())
  );

drop policy if exists "Admin delete images" on storage.objects;
create policy "Admin delete images"
  on storage.objects for delete
  using (
    bucket_id = 'images'
    and (select public.is_admin())
  );
