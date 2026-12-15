-- Moreira Motos: estrutura futura para o módulo de simulação comercial.
-- Aplicar somente depois de provisionar o projeto Supabase e revisar os perfis.

create table if not exists public.payment_settings (
  id uuid primary key default gen_random_uuid(),
  method text not null check (method in ('pix', 'cash', 'card', 'financing')),
  enabled boolean not null default false,
  rules jsonb not null default '[]'::jsonb,
  config jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (method)
);

create table if not exists public.commercial_simulations (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid,
  created_by uuid not null references auth.users(id),
  method text not null check (method in ('pix', 'cash', 'card', 'financing')),
  vehicle_price_cents integer not null check (vehicle_price_cents >= 0),
  entry_cents integer not null default 0 check (entry_cents >= 0),
  installments integer check (installments is null or installments > 0),
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.commercial_settings_history (
  id uuid primary key default gen_random_uuid(),
  changed_by uuid not null references auth.users(id),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists commercial_simulations_created_by_idx
  on public.commercial_simulations (created_by, created_at desc);

alter table public.payment_settings enable row level security;
alter table public.commercial_simulations enable row level security;
alter table public.commercial_settings_history enable row level security;

-- Ajuste a função/role abaixo ao modelo de perfis aprovado no Supabase.
create policy "authenticated can read payment settings"
  on public.payment_settings for select to authenticated using (true);

create policy "authorized users manage payment settings"
  on public.payment_settings for all to authenticated
  using (auth.uid() = updated_by)
  with check (auth.uid() = updated_by);

create policy "users read own simulations"
  on public.commercial_simulations for select to authenticated
  using (auth.uid() = created_by);

create policy "users create own simulations"
  on public.commercial_simulations for insert to authenticated
  with check (auth.uid() = created_by);

create policy "users read own settings history"
  on public.commercial_settings_history for select to authenticated
  using (auth.uid() = changed_by);
