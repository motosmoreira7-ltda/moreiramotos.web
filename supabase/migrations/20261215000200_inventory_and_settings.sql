do $$ begin create type public.inventory_movement_type as enum ('acquisition', 'status_change', 'sale', 'trade_in', 'adjustment', 'archive'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_method as enum ('pix', 'cash', 'card', 'financing'); exception when duplicate_object then null; end $$;

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete restrict,
  movement_type public.inventory_movement_type not null,
  from_status public.motorcycle_status,
  to_status public.motorcycle_status,
  quantity integer not null default 1 check (quantity > 0),
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_status is not null or to_status is not null)
);

create table if not exists public.payment_settings (
  id uuid primary key default gen_random_uuid(),
  method public.payment_method not null unique,
  enabled boolean not null default false,
  discount_percent numeric(7,4) not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  monthly_rate_percent numeric(7,4) check (monthly_rate_percent is null or (monthly_rate_percent >= 0 and monthly_rate_percent <= 100)),
  min_entry_cents bigint check (min_entry_cents is null or min_entry_cents >= 0),
  max_installments smallint,
  note text,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (method <> 'card' or (max_installments between 1 and 24)),
  check (method <> 'financing' or (max_installments between 1 and 48)),
  check (method in ('card', 'financing') or max_installments is null),
  check (method <> 'financing' or monthly_rate_percent is not null)
);

create table if not exists public.card_installment_rules (
  id uuid primary key default gen_random_uuid(),
  payment_setting_id uuid not null references public.payment_settings(id) on delete cascade,
  installments smallint not null check (installments between 1 and 24),
  adjustment_percent numeric(7,4) not null default 0 check (adjustment_percent >= 0 and adjustment_percent <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (payment_setting_id, installments)
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete restrict,
  cost_cents bigint not null check (cost_cents >= 0),
  origin text not null default '',
  purchased_at date not null default current_date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete restrict,
  promotional_price_cents bigint not null check (promotional_price_cents >= 0),
  starts_on date not null,
  ends_on date not null,
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create index if not exists inventory_movements_bike_date_idx on public.inventory_movements (motorcycle_id, created_at desc);
create index if not exists promotions_active_idx on public.promotions (motorcycle_id, starts_on, ends_on) where active;
create index if not exists purchases_bike_date_idx on public.purchases (motorcycle_id, purchased_at desc);

drop trigger if exists payment_settings_set_updated_at on public.payment_settings;
create trigger payment_settings_set_updated_at before update on public.payment_settings for each row execute function public.set_updated_at();
drop trigger if exists card_rules_set_updated_at on public.card_installment_rules;
create trigger card_rules_set_updated_at before update on public.card_installment_rules for each row execute function public.set_updated_at();
drop trigger if exists promotions_set_updated_at on public.promotions;
create trigger promotions_set_updated_at before update on public.promotions for each row execute function public.set_updated_at();
