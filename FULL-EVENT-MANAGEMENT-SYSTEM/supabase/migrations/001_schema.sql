-- EVENTORA PostgreSQL Schema (001_schema.sql)
-- Production-grade relational schema for Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  role text not null default 'participant' check (role in ('participant', 'organiser', 'admin')),
  avatar_url text,
  organization text,
  bio text,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_email on public.profiles(email);

-- 2. Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  slug text not null unique,
  short_description text not null,
  description text not null,
  category text not null,
  cover_image text,
  event_mode text not null check (event_mode in ('online', 'offline', 'hybrid')),
  venue text not null,
  meeting_url text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  registration_deadline timestamptz not null,
  capacity integer not null check (capacity > 0 and capacity <= 50000),
  waitlist_enabled boolean not null default true,
  approval_required boolean not null default false,
  publication_status text not null default 'draft' check (publication_status in ('draft', 'published', 'unpublished', 'suspended')),
  eligibility text,
  registration_instructions text,
  contact_email text,
  organiser_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_event_dates check (end_at >= start_at),
  constraint chk_deadline_before_end check (registration_deadline <= end_at)
);

create index if not exists idx_events_organiser on public.events(organiser_id);
create index if not exists idx_events_status_start on public.events(publication_status, start_at);
create index if not exists idx_events_category on public.events(category);
create index if not exists idx_events_slug on public.events(slug);

-- 3. Registrations
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'confirmed', 'waitlisted', 'rejected', 'cancelled', 'attended')),
  notes text,
  organization text,
  phone text,
  registered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_registration_event_participant unique (event_id, participant_id)
);

create index if not exists idx_registrations_event_status on public.registrations(event_id, status, registered_at);
create index if not exists idx_registrations_participant on public.registrations(participant_id, registered_at desc);

-- 4. Tickets (QR SmartPass)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  unique_ticket_code text not null unique,
  status text not null default 'active' check (status in ('active', 'used', 'cancelled', 'revoked')),
  created_at timestamptz not null default now()
);

create index if not exists idx_tickets_code on public.tickets(unique_ticket_code);

-- 5. Announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  organiser_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  message text not null check (char_length(trim(message)) >= 2),
  created_at timestamptz not null default now()
);

create index if not exists idx_announcements_event on public.announcements(event_id, created_at desc);

-- 6. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null check (type in ('registration', 'waitlist', 'approval', 'cancellation', 'announcement', 'schedule', 'capacity', 'checkin', 'moderation')),
  link_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- 7. Check-ins
create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.tickets(id) on delete cascade,
  checked_in_by uuid not null references public.profiles(id),
  checked_in_at timestamptz not null default now()
);

-- 8. Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- 9. Platform Settings
create table if not exists public.platform_settings (
  id text primary key default 'default',
  platform_name text not null default 'EVENTORA',
  default_waitlist_enabled boolean not null default true,
  max_event_capacity integer not null default 5000 check (max_event_capacity > 0),
  allow_public_organiser_signup boolean not null default true,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values ('default') on conflict (id) do nothing;

-- Updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_registrations_updated_at on public.registrations;
create trigger trg_registrations_updated_at
  before update on public.registrations
  for each row execute function public.handle_updated_at();
