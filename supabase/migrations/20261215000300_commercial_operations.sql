do $$ begin create type public.negotiation_source as enum ('site', 'counter'); exception when duplicate_object then null; end $$;
do $$ begin create type public.negotiation_stage as enum ('open', 'in_service', 'proposal', 'awaiting_approval', 'completed', 'cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.sale_status as enum ('completed', 'cancelled'); exception when duplicate_object then null; end $$;

create table if not exists public.negotiations (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid references public.motorcycles(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  assigned_seller_id uuid references public.profiles(id) on delete set null,
  source public.negotiation_source not null,
  stage public.negotiation_stage not null default 'open',
  proposal_cents bigint check (proposal_cents is null or proposal_cents >= 0),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.negotiation_events (
  id uuid primary key default gen_random_uuid(),
  negotiation_id uuid not null references public.negotiations(id) on delete cascade,
  event_type text not null,
  from_stage public.negotiation_stage,
  to_stage public.negotiation_stage,
  payload jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid references public.motorcycles(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  seller_id uuid references public.profiles(id) on delete set null,
  negotiation_id uuid references public.negotiations(id) on delete set null,
  source text not null default '',
  payment_method public.payment_method not null,
  amount_cents bigint not null check (amount_cents >= 0),
  confirmed boolean not null default false,
  status public.sale_status not null default 'completed',
  sale_date timestamptz not null default now(),
  cancellation_reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete restrict,
  method public.payment_method not null,
  amount_cents bigint not null check (amount_cents >= 0),
  confirmed boolean not null default false,
  received_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.trade_ins (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid references public.sales(id) on delete set null,
  received_motorcycle_id uuid references public.motorcycles(id) on delete set null,
  brand text not null,
  model text not null,
  model_year smallint,
  assessed_value_cents bigint not null check (assessed_value_cents >= 0),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.commercial_simulations (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid references public.motorcycles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  method public.payment_method not null,
  vehicle_price_cents bigint not null check (vehicle_price_cents >= 0),
  entry_cents bigint not null default 0 check (entry_cents >= 0),
  installments smallint check (installments is null or installments between 1 and 48),
  result jsonb not null,
  payment_settings_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists negotiations_seller_stage_idx on public.negotiations (assigned_seller_id, stage) where deleted_at is null;
create index if not exists negotiation_events_negotiation_date_idx on public.negotiation_events (negotiation_id, created_at desc);
create index if not exists sales_date_idx on public.sales (sale_date desc);
create index if not exists sales_seller_idx on public.sales (seller_id, sale_date desc);
create index if not exists simulations_creator_date_idx on public.commercial_simulations (created_by, created_at desc);
create unique index if not exists one_completed_sale_per_motorcycle on public.sales (motorcycle_id) where status = 'completed' and motorcycle_id is not null;

drop trigger if exists negotiations_set_updated_at on public.negotiations;
create trigger negotiations_set_updated_at before update on public.negotiations for each row execute function public.set_updated_at();
