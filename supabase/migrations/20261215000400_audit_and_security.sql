create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_entity_idx on public.audit_events (entity_type, entity_id, created_at desc);
create index if not exists audit_events_actor_idx on public.audit_events (actor_id, created_at desc);

create or replace function public.is_active_user() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active);
$$;
create or replace function public.has_role(required_role public.app_role) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role = required_role);
$$;

create or replace function public.audit_row_change() returns trigger language plpgsql security definer set search_path = public as $$
declare old_row jsonb; new_row jsonb; entity uuid;
begin
  old_row := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  new_row := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  entity := nullif(coalesce(new_row, old_row)->>'id', '')::uuid;
  insert into public.audit_events(actor_id, action, entity_type, entity_id, before_data, after_data)
  values (auth.uid(), lower(tg_op), tg_table_name, entity, old_row, new_row);
  return coalesce(new, old);
end $$;

drop trigger if exists audit_payment_settings on public.payment_settings;
create trigger audit_payment_settings after insert or update or delete on public.payment_settings for each row execute function public.audit_row_change();
drop trigger if exists audit_company_settings on public.company_settings;
create trigger audit_company_settings after insert or update or delete on public.company_settings for each row execute function public.audit_row_change();
drop trigger if exists audit_promotions on public.promotions;
create trigger audit_promotions after insert or update or delete on public.promotions for each row execute function public.audit_row_change();
drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after update on public.profiles for each row execute function public.audit_row_change();

create or replace view public.motorcycle_catalog with (security_invoker = true) as
select id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition,
       asking_price_cents, status, featured, description, features, created_at
from public.motorcycles where deleted_at is null;

create or replace view public.storefront_settings with (security_invoker = true) as
select name, whatsapp, instagram, address, hours, about, logo_path, low_stock_threshold
from public.company_settings where singleton_key = 'default';

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.motorcycles enable row level security;
alter table public.motorcycle_images enable row level security;
alter table public.company_settings enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.payment_settings enable row level security;
alter table public.card_installment_rules enable row level security;
alter table public.purchases enable row level security;
alter table public.promotions enable row level security;
alter table public.negotiations enable row level security;
alter table public.negotiation_events enable row level security;
alter table public.sales enable row level security;
alter table public.sale_payments enable row level security;
alter table public.trade_ins enable row level security;
alter table public.commercial_simulations enable row level security;
alter table public.audit_events enable row level security;

create policy catalog_public_read on public.motorcycles for select to anon, authenticated using (status = 'available' and deleted_at is null);
create policy storefront_public_read on public.company_settings for select to anon, authenticated using (singleton_key = 'default');
create policy owner_storefront_manage on public.company_settings for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy authenticated_profile_read on public.profiles for select to authenticated using (id = auth.uid() or public.has_role('owner'));
create policy owner_profile_manage on public.profiles for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy authenticated_motorcycle_read on public.motorcycles for select to authenticated using (public.is_active_user());
create policy owner_motorcycle_manage on public.motorcycles for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy authenticated_images_read on public.motorcycle_images for select to authenticated using (public.is_active_user());
create policy public_images_read on public.motorcycle_images for select to anon using (exists (select 1 from public.motorcycles m where m.id = motorcycle_id and m.status = 'available' and m.deleted_at is null));
create policy owner_images_manage on public.motorcycle_images for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));

create policy seller_payment_read on public.payment_settings for select to authenticated using (public.is_active_user());
create policy owner_payment_manage on public.payment_settings for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_card_rules_read on public.card_installment_rules for select to authenticated using (public.is_active_user());
create policy owner_card_rules_manage on public.card_installment_rules for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_inventory_read on public.inventory_movements for select to authenticated using (public.is_active_user());
create policy owner_inventory_manage on public.inventory_movements for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_customer_access on public.customers for all to authenticated using (public.is_active_user()) with check (public.is_active_user());
create policy seller_purchase_read on public.purchases for select to authenticated using (public.is_active_user());
create policy owner_purchase_manage on public.purchases for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_promotions_read on public.promotions for select to authenticated using (public.is_active_user());
create policy owner_promotions_manage on public.promotions for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_negotiations_access on public.negotiations for all to authenticated using (public.has_role('owner') or assigned_seller_id = auth.uid()) with check (public.has_role('owner') or assigned_seller_id = auth.uid());
create policy seller_sales_read on public.sales for select to authenticated using (public.has_role('owner') or seller_id = auth.uid());
create policy seller_sales_create on public.sales for insert to authenticated with check (public.is_active_user() and (seller_id = auth.uid() or public.has_role('owner')));
create policy owner_sales_manage on public.sales for update to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy seller_sale_payments_read on public.sale_payments for select to authenticated using (public.has_role('owner') or exists (select 1 from public.sales s where s.id = sale_id and s.seller_id = auth.uid()));
create policy seller_trade_ins_access on public.trade_ins for all to authenticated using (public.is_active_user()) with check (public.is_active_user());
create policy seller_negotiation_events_access on public.negotiation_events for select to authenticated using (public.has_role('owner') or exists (select 1 from public.negotiations n where n.id = negotiation_id and n.assigned_seller_id = auth.uid()));
create policy seller_negotiation_events_insert on public.negotiation_events for insert to authenticated with check (public.is_active_user() and actor_id = auth.uid());
create policy seller_simulations_access on public.commercial_simulations for all to authenticated using (public.has_role('owner') or created_by = auth.uid()) with check (public.has_role('owner') or created_by = auth.uid());
create policy owner_audit_read on public.audit_events for select to authenticated using (public.has_role('owner'));

revoke all on table public.profiles, public.customers, public.motorcycles, public.motorcycle_images, public.company_settings,
  public.inventory_movements, public.payment_settings, public.card_installment_rules, public.purchases, public.promotions,
  public.negotiations, public.negotiation_events, public.sales, public.sale_payments, public.trade_ins,
  public.commercial_simulations, public.audit_events from anon;
grant select on public.motorcycle_catalog, public.storefront_settings to anon;
grant select on public.motorcycle_catalog, public.storefront_settings to authenticated;
grant select on public.profiles, public.motorcycles, public.motorcycle_images, public.company_settings, public.inventory_movements,
  public.customers, public.payment_settings, public.card_installment_rules, public.purchases, public.promotions,
  public.negotiations, public.negotiation_events, public.sales, public.sale_payments, public.trade_ins,
  public.commercial_simulations to authenticated;
grant insert, update, delete on public.customers, public.motorcycles, public.motorcycle_images, public.company_settings,
  public.inventory_movements, public.payment_settings, public.card_installment_rules, public.purchases, public.promotions,
  public.negotiations, public.negotiation_events, public.sales, public.sale_payments, public.trade_ins,
  public.commercial_simulations to authenticated;
grant execute on function public.is_active_user(), public.has_role(public.app_role) to authenticated;
