create extension if not exists "pgcrypto";

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  admin_token_hash text not null,
  current_material_id uuid null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  type text not null check (type in ('text', 'image')),
  title text null,
  body text null,
  image_path text null,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint materials_type_payload_check check (
    (type = 'text' and body is not null and image_path is null)
    or
    (type = 'image' and image_path is not null)
  )
);

alter table public.sessions
  add constraint sessions_current_material_fk
  foreign key (current_material_id)
  references public.materials(id)
  on delete set null;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  material_id uuid null references public.materials(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 30),
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('clap', 'sparkle', 'party', 'heart')),
  count int not null default 0,
  updated_at timestamptz not null default now(),
  unique (session_id, reaction_type)
);

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('admin_token_failed', 'comment_rate_limited', 'session_rate_limited')),
  session_id uuid null references public.sessions(id) on delete cascade,
  ip_hash text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null check (event_key in ('comment_post', 'session_create')),
  session_id uuid null references public.sessions(id) on delete cascade,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sessions_expires_at on public.sessions (expires_at);
create index if not exists idx_materials_session_order on public.materials (session_id, display_order);
create index if not exists idx_comments_session_created on public.comments (session_id, created_at desc);
create index if not exists idx_security_events_lookup on public.security_events (event_type, ip_hash, created_at desc);
create index if not exists idx_rate_limit_events_lookup on public.rate_limit_events (event_key, ip_hash, created_at desc);

alter table public.sessions enable row level security;
alter table public.materials enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.security_events enable row level security;
alter table public.rate_limit_events enable row level security;

create policy "sessions_select_all"
on public.sessions
for select
to anon, authenticated
using (true);

create policy "materials_select_all"
on public.materials
for select
to anon, authenticated
using (true);

create policy "comments_select_all"
on public.comments
for select
to anon, authenticated
using (true);

create policy "reactions_select_all"
on public.reactions
for select
to anon, authenticated
using (true);

alter publication supabase_realtime add table public.sessions;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.materials;

insert into storage.buckets (id, name, public)
values ('session-materials', 'session-materials', true)
on conflict (id) do nothing;

