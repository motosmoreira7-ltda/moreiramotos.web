-- Execute manually in Supabase SQL Editor after deploying the frontend changes.
-- Keeps originals and adds immutable WebP derivative URLs.
alter table public.motorcycle_images
  add column if not exists thumbnail_url text,
  add column if not exists card_url text,
  add column if not exists product_url text;

create or replace view public.motorcycle_catalog_images
with (security_invoker = true) as
select motorcycle_id, public_url, storage_path, thumbnail_url, card_url, product_url, sort_order
from public.motorcycle_images;

grant select on public.motorcycle_catalog_images to anon, authenticated;

-- No RLS or Storage policy is weakened here. Existing policies continue to
-- control writes to motorcycle_images; the frontend never receives service_role.
