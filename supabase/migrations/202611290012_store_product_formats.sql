begin;

alter table public.external_products
  drop constraint external_products_product_type_check,
  add constraint external_products_product_type_check check (
    product_type in ('course','consultation','pdf','other','ebook','notion','preset','guide','membership')
  ),
  add constraint external_products_membership_checkout_check check (
    product_type <> 'membership' or checkout_mode = 'external'
  );

alter table public.external_products drop constraint external_products_checkout_details;
alter table public.external_products add constraint external_products_checkout_details check (
  case checkout_mode
  when 'external' then checkout_url is not null and char_length(checkout_url) <= 500
    and (
      checkout_url ~ '^https://(buy\.stripe\.com|rzp\.io|paypal\.me|[a-z0-9-]+\.gumroad\.com)/'
      or (product_type = 'consultation' and checkout_url ~ '^https://calendly\.com/')
    )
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

commit;
