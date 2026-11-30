begin;
alter table public.external_products
  drop constraint external_products_product_type_check,
  add column whatsapp_number text,
  add constraint external_products_product_type_check check (
    product_type in ('course','consultation','pdf','other','ebook','notion','preset','guide','membership','whatsapp_consultation','whatsapp_community')
  ),
  add constraint external_products_whatsapp_checkout_check check (
    case when product_type in ('whatsapp_consultation','whatsapp_community')
    then checkout_mode in ('external','upi') and whatsapp_number is not null and whatsapp_number ~ '^[1-9][0-9]{7,14}$'
    else whatsapp_number is null end
  );
grant insert(whatsapp_number), update(whatsapp_number) on public.external_products to authenticated;
commit;
