create extension if not exists pgcrypto;

do $$ begin create type public.app_role as enum ('owner', 'seller'); exception when duplicate_object then null; end $$;
do $$ begin create type public.motorcycle_status as enum ('available', 'negotiating', 'reserved', 'sold', 'unavailable', 'archived'); exception when duplicate_object then null; end $$;
do $$ begin create type public.motorcycle_condition as enum ('new', 'used'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text,
  role public.app_role not null default 'seller',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.motorcycles (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text not null,
  version text not null default '',
  manufacture_year smallint not null check (manufacture_year between 1900 and 2200),
  model_year smallint not null check (model_year between 1900 and 2200),
  kilometers integer not null default 0 check (kilometers >= 0),
  color text not null default '',
  engine_cc integer not null default 0 check (engine_cc >= 0),
  fuel text not null default '',
  condition public.motorcycle_condition not null,
  asking_price_cents bigint not null check (asking_price_cents >= 0),
  cost_cents bigint not null default 0 check (cost_cents >= 0),
  status public.motorcycle_status not null default 'available',
  featured boolean not null default false,
  description text not null default '',
  features text not null default '',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.motorcycle_images (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  storage_path text not null,
  public_url text,
  alt_text text,
  sort_order smallint not null default 0 check (sort_order >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.company_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null default 'default' unique check (singleton_key = 'default'),
  name text not null default 'Moreira Motos',
  whatsapp text not null default '',
  instagram text not null default '',
  address text not null default '',
  hours text not null default '',
  about text not null default '',
  logo_path text,
  low_stock_threshold integer not null default 1 check (low_stock_threshold >= 0),
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists motorcycles_catalog_idx on public.motorcycles (status, featured, created_at desc) where deleted_at is null;
create index if not exists motorcycles_search_idx on public.motorcycles (brand, model) where deleted_at is null;
create index if not exists motorcycle_images_motorcycle_idx on public.motorcycle_images (motorcycle_id, sort_order);
create index if not exists customers_phone_idx on public.customers (phone) where deleted_at is null;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at before update on public.customers for each row execute function public.set_updated_at();
drop trigger if exists motorcycles_set_updated_at on public.motorcycles;
create trigger motorcycles_set_updated_at before update on public.motorcycles for each row execute function public.set_updated_at();
drop trigger if exists company_settings_set_updated_at on public.company_settings;
create trigger company_settings_set_updated_at before update on public.company_settings for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, email) values (new.id, coalesce(new.email, 'Usuário'), new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
