begin;

alter table public.external_products
  add column checkout_mode text not null default 'external',
  add column upi_id text,
  add column upi_payee text,
  add column price_paise integer,
  alter column checkout_url drop not null,
  drop constraint external_products_checkout_url_check;

alter table public.external_products add constraint external_products_checkout_details check (
  case checkout_mode
  when 'external' then checkout_url is not null and char_length(checkout_url) <= 500
    and checkout_url ~ '^https://(buy\.stripe\.com|rzp\.io|paypal\.me|[a-z0-9-]+\.gumroad\.com)/'
    and upi_id is null and upi_payee is null and price_paise is null
  when 'free' then checkout_url is not null and char_length(checkout_url) <= 500
    and checkout_url ~ '^https://[^[:space:]]+$'
    and upi_id is null and upi_payee is null and price_paise is null
  when 'upi' then checkout_url is null and upi_id is not null and char_length(upi_id) <= 120
    and upi_id ~ '^[a-zA-Z0-9][a-zA-Z0-9._-]*@[a-zA-Z0-9][a-zA-Z0-9-]*$'
    and upi_payee is not null and char_length(trim(upi_payee)) between 1 and 80
    and price_paise is not null and price_paise between 1 and 10000000
  else false
  end
);

grant insert(checkout_mode,upi_id,upi_payee,price_paise),
      update(checkout_mode,upi_id,upi_payee,price_paise)
on public.external_products to authenticated;

commit;
