-- Crystal People (Lite) — Supabase PostgreSQL Schema
-- Safe to re-run (idempotent DDL)

create extension if not exists pgcrypto;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  employee_code text unique not null,
  name text not null,
  role_title text not null,
  department text not null check (
    department in ('Cold Room A', 'Cold Room B', 'Dispatch', 'Inventory', 'Quality Control')
  ),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  review_month date not null check (extract(day from review_month) = 1),
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  comment text not null check (char_length(trim(comment)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, review_month)
);

create table if not exists public.ai_summaries (
  id uuid primary key default gen_random_uuid(),
  review_month date unique not null check (extract(day from review_month) = 1),
  reviews_snapshot_count int not null check (reviews_snapshot_count >= 0),
  summary_json jsonb not null,
  model_used text not null,
  generated_at timestamptz not null default now()
);

create index if not exists idx_reviews_month on public.reviews (review_month);
create index if not exists idx_reviews_employee_month on public.reviews (employee_id, review_month desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_reviews_set_updated_at on public.reviews;
create trigger trg_reviews_set_updated_at
before update on public.reviews
for each row
execute function public.set_updated_at();

-- Enable Row Level Security on all tables with NO public/anon policies.
-- All reads and writes go through Next.js server-side Route Handlers using SUPABASE_SECRET_KEY.
alter table public.employees enable row level security;
alter table public.reviews enable row level security;
alter table public.ai_summaries enable row level security;

-- Ensure the server-side secret key role has full table privileges while anon/authenticated remain blocked by RLS
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.employees to service_role;
grant select, insert, update, delete on table public.reviews to service_role;
grant select, insert, update, delete on table public.ai_summaries to service_role;
