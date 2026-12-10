-- ============================================================================
-- Kora Business — Supabase setup
-- Run this whole file once in the Supabase Dashboard → SQL Editor.
-- It is written to be safe to run again: tables use IF NOT EXISTS, policies
-- and triggers are dropped first, and seed/backfill inserts use ON CONFLICT.
-- ============================================================================

begin;

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles (extends auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  first_name text,
  last_name text,
  full_name text,
  phone text,
  country text,
  avatar_url text,
  language text default 'en' check (language in ('en', 'fr', 'rw')),
  theme text default 'system' check (theme in ('light', 'dark', 'system', 'custom')),
  workspace_mode text default 'simple' check (workspace_mode in ('simple', 'professional')),
  browse_anonymously boolean default false,
  stop_tracking_profile boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Adds columns when an older profiles table already exists.
alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists country text;
alter table public.profiles add column if not exists avatar_url text;

-- ----------------------------------------------------------------------------
-- 2. Businesses
-- ----------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  type text not null check (type in (
    'retail', 'supermarket', 'restaurant', 'garage', 'salon', 'school',
    'transport', 'logistics', 'tourism', 'realEstate', 'freelancer',
    'serviceProvider', 'sme', 'other'
  )),
  location text not null,
  phone text not null,
  email text,
  website text,
  logo_url text,
  description text,
  model text not null default 'products' check (model in (
    'products', 'services', 'both', 'restaurant', 'retail', 'garage',
    'salon', 'school', 'transport', 'other'
  )),
  plan text not null default 'free' check (plan in ('free', 'starter', 'premium', 'lifetime')),
  is_published boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.businesses add column if not exists is_published boolean not null default false;
alter table public.businesses add column if not exists description text;
alter table public.businesses add column if not exists website text;
alter table public.businesses add column if not exists logo_url text;

-- Kora Find map columns (safe to run on an existing database).
-- latitude/longitude stay NULL when unknown: the UI must never draw a precise
-- marker for a business without coordinates.
alter table public.businesses add column if not exists latitude double precision;
alter table public.businesses add column if not exists longitude double precision;
alter table public.businesses add column if not exists district text;
alter table public.businesses add column if not exists sector text;
alter table public.businesses add column if not exists opening_hours text;
-- How the listing entered the directory. 'kora_owner' means the business
-- itself manages its Kora account; community/partner listings were added by
-- someone else on its behalf.
alter table public.businesses add column if not exists listing_source text not null default 'kora_owner'
  check (listing_source in ('kora_owner', 'community', 'partner'));
-- Display-only status. Owners may request a review (unverified -> pending);
-- only the Kora team can mark a listing verified or rejected (see the
-- guard_business_verification trigger below).
alter table public.businesses add column if not exists verification_status text not null default 'unverified'
  check (verification_status in ('unverified', 'pending', 'verified', 'rejected'));
alter table public.businesses add column if not exists verified_at timestamptz;

create index if not exists idx_businesses_location
  on public.businesses (latitude, longitude)
  where latitude is not null and longitude is not null;
create index if not exists idx_businesses_district on public.businesses (district);
create index if not exists idx_businesses_verification on public.businesses (verification_status);

create index if not exists idx_businesses_owner on public.businesses(owner_id);
create index if not exists idx_businesses_published on public.businesses(is_published) where is_published = true;
create index if not exists idx_businesses_type on public.businesses(type);

-- ----------------------------------------------------------------------------
-- 3. Team membership
-- ----------------------------------------------------------------------------
create table if not exists public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'admin', 'manager', 'staff', 'viewer')),
  permissions jsonb not null default '{}'::jsonb,
  invited_at timestamptz default now(),
  accepted_at timestamptz,
  unique (business_id, user_id)
);

create index if not exists idx_business_members_user on public.business_members(user_id);
create index if not exists idx_business_members_business on public.business_members(business_id);

-- ----------------------------------------------------------------------------
-- 4. Customers, suppliers and products
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  address text,
  notes text,
  balance numeric(12,2) not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  contact_person text,
  balance numeric(12,2) not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  selling_price numeric(12,2) not null default 0,
  cost_price numeric(12,2),
  category text,
  brand text,
  supplier_name text,
  unit text default 'pcs',
  image_url text,
  stock_managed boolean default true,
  current_stock integer default 0,
  low_stock_threshold integer default 10,
  sku text,
  barcode text,
  is_service boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_customers_business on public.customers(business_id);
create index if not exists idx_suppliers_business on public.suppliers(business_id);
create index if not exists idx_products_business on public.products(business_id);
create index if not exists idx_products_name on public.products(business_id, name);

-- Added for Kora Voice Smart Entry (safe to run on an existing database).
alter table public.products add column if not exists brand text;
alter table public.products add column if not exists supplier_name text;

-- ----------------------------------------------------------------------------
-- 5. Stock movements
-- ----------------------------------------------------------------------------
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity_change integer not null,
  type text not null check (type in ('sale', 'purchase', 'adjustment', 'return', 'waste', 'initial')),
  reason text,
  reference_id uuid,
  reference_type text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create index if not exists idx_stock_movements_business on public.stock_movements(business_id);
create index if not exists idx_stock_movements_product on public.stock_movements(product_id);

-- ----------------------------------------------------------------------------
-- 6. Sales and sale items
-- ----------------------------------------------------------------------------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  sale_number text not null,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('paid', 'partial', 'unpaid', 'refunded', 'cancelled')),
  remaining_amount numeric(12,2) not null default 0,
  status text not null default 'completed' check (status in ('completed', 'cancelled', 'refunded')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null default 1,
  unit_price numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

create index if not exists idx_sales_business on public.sales(business_id);
create index if not exists idx_sales_customer on public.sales(customer_id);
create index if not exists idx_sales_created on public.sales(created_at);
create index if not exists idx_sale_items_sale on public.sale_items(sale_id);

-- ----------------------------------------------------------------------------
-- 7. Payments
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  method text not null check (method in ('cash', 'mobile_money', 'bank', 'other')),
  related_type text not null check (related_type in ('sale', 'purchase', 'customer_balance', 'supplier_balance', 'expense')),
  related_id uuid not null,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create index if not exists idx_payments_business on public.payments(business_id);
create index if not exists idx_payments_related on public.payments(related_type, related_id);

-- ----------------------------------------------------------------------------
-- 8. Expenses
-- ----------------------------------------------------------------------------
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  is_default boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  amount numeric(12,2) not null default 0,
  category text not null,
  expense_date date not null default current_date,
  payment_method text not null check (payment_method in ('cash', 'mobile_money', 'bank', 'other')),
  description text,
  supplier_id uuid references public.suppliers(id) on delete set null,
  receipt_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_expenses_business on public.expenses(business_id);
create index if not exists idx_expenses_category on public.expenses(category);
create index if not exists idx_expense_categories_business on public.expense_categories(business_id);

-- ----------------------------------------------------------------------------
-- 9. Purchases
-- ----------------------------------------------------------------------------
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  purchase_number text not null,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('paid', 'partial', 'unpaid')),
  remaining_amount numeric(12,2) not null default 0,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null default 1,
  unit_cost numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

create index if not exists idx_purchases_business on public.purchases(business_id);
create index if not exists idx_purchase_items_purchase on public.purchase_items(purchase_id);

-- ----------------------------------------------------------------------------
-- 10. Profile insights events
-- ----------------------------------------------------------------------------
create table if not exists public.profile_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.businesses(id) on delete cascade,
  session_id text not null,
  viewer_user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('view', 'click', 'scroll', 'contact', 'product_view', 'follow', 'share')),
  target text,
  path text not null,
  occurred_at timestamptz default now(),
  device_type text check (device_type in ('mobile', 'desktop', 'tablet')),
  browser_family text,
  country text,
  city text,
  referrer_type text check (referrer_type in ('direct', 'search', 'external', 'social', 'qr', 'unknown')),
  dwell_ms integer
);

create index if not exists idx_profile_events_profile on public.profile_events(profile_id);
create index if not exists idx_profile_events_occurred on public.profile_events(occurred_at);
create index if not exists idx_profile_events_session on public.profile_events(session_id);

-- ----------------------------------------------------------------------------
-- 11. Subscriptions
-- ----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan text not null check (plan in ('free', 'starter', 'premium', 'lifetime')),
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired', 'past_due')),
  started_at timestamptz default now(),
  expires_at timestamptz,
  cancelled_at timestamptz,
  payment_method text,
  payment_reference text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_subscriptions_business on public.subscriptions(business_id);

-- ----------------------------------------------------------------------------
-- 12. Audit logs
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz default now()
);

create index if not exists idx_audit_logs_business on public.audit_logs(business_id);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at);

-- ----------------------------------------------------------------------------
-- 13. Kora Find Pro follows
-- ----------------------------------------------------------------------------
create table if not exists public.business_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, business_id)
);

create index if not exists idx_business_follows_user on public.business_follows(user_id);
create index if not exists idx_business_follows_business on public.business_follows(business_id);

-- ============================================================================
-- Helper functions used by RLS.
-- SECURITY DEFINER avoids recursive RLS lookups on business_members.
-- ============================================================================
create or replace function public.is_business_member(p_business_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = p_business_id and user_id = p_user_id
  );
$$;

create or replace function public.is_business_owner(p_business_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.businesses
    where id = p_business_id and owner_id = p_user_id
  );
$$;

create or replace function public.can_manage_business(p_business_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.businesses
    where id = p_business_id and owner_id = p_user_id
  ) or exists (
    select 1
    from public.business_members
    where business_id = p_business_id
      and user_id = p_user_id
      and role in ('owner', 'admin', 'manager')
  );
$$;

grant execute on function public.is_business_member(uuid, uuid) to anon, authenticated;
grant execute on function public.is_business_owner(uuid, uuid) to anon, authenticated;
grant execute on function public.can_manage_business(uuid, uuid) to anon, authenticated;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.profile_events enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.business_follows enable row level security;

-- Profiles -------------------------------------------------------------------
drop policy if exists "Profiles: read own" on public.profiles;
create policy "Profiles: read own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Profiles: insert own" on public.profiles;
create policy "Profiles: insert own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Profiles: update own" on public.profiles;
create policy "Profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Businesses -----------------------------------------------------------------
drop policy if exists "Businesses: public directory" on public.businesses;
create policy "Businesses: public directory" on public.businesses
  for select using (
    is_published = true
    or owner_id = auth.uid()
    or public.is_business_member(id, auth.uid())
  );

drop policy if exists "Businesses: owner creates" on public.businesses;
create policy "Businesses: owner creates" on public.businesses
  for insert with check (owner_id = auth.uid());

drop policy if exists "Businesses: managers update" on public.businesses;
create policy "Businesses: managers update" on public.businesses
  for update using (public.can_manage_business(id, auth.uid()))
  with check (public.can_manage_business(id, auth.uid()));

drop policy if exists "Businesses: owner deletes" on public.businesses;
create policy "Businesses: owner deletes" on public.businesses
  for delete using (owner_id = auth.uid());

-- Business members -----------------------------------------------------------
drop policy if exists "Members: read team" on public.business_members;
create policy "Members: read team" on public.business_members
  for select using (
    user_id = auth.uid()
    or public.is_business_member(business_id, auth.uid())
  );

drop policy if exists "Members: owners add" on public.business_members;
create policy "Members: owners add" on public.business_members
  for insert with check (public.is_business_owner(business_id, auth.uid()));

drop policy if exists "Members: owners update" on public.business_members;
create policy "Members: owners update" on public.business_members
  for update using (public.is_business_owner(business_id, auth.uid()))
  with check (public.is_business_owner(business_id, auth.uid()));

drop policy if exists "Members: owners remove or leave" on public.business_members;
create policy "Members: owners remove or leave" on public.business_members
  for delete using (
    public.is_business_owner(business_id, auth.uid())
    or user_id = auth.uid()
  );

-- Business-scoped tables ------------------------------------------------------
-- All members can read; owners, admins and managers can write.
do $$
declare
  table_name text;
  tables text[] := array[
    'customers', 'suppliers', 'products', 'stock_movements', 'sales',
    'payments', 'expense_categories', 'expenses', 'purchases',
    'subscriptions', 'audit_logs'
  ];
begin
  foreach table_name in array tables loop
    execute format('drop policy if exists "Members read %s" on public.%I', table_name, table_name);
    execute format(
      'create policy "Members read %s" on public.%I for select using (public.is_business_member(business_id, auth.uid()))',
      table_name, table_name
    );

    execute format('drop policy if exists "Managers write %s" on public.%I', table_name, table_name);
    execute format(
      'create policy "Managers write %s" on public.%I for all using (public.can_manage_business(business_id, auth.uid())) with check (public.can_manage_business(business_id, auth.uid()))',
      table_name, table_name
    );
  end loop;
end $$;

-- Sale items -----------------------------------------------------------------
drop policy if exists "Members read sale_items" on public.sale_items;
create policy "Members read sale_items" on public.sale_items
  for select using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.is_business_member(s.business_id, auth.uid())
    )
  );

drop policy if exists "Managers write sale_items" on public.sale_items;
create policy "Managers write sale_items" on public.sale_items
  for all using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.can_manage_business(s.business_id, auth.uid())
    )
  ) with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.can_manage_business(s.business_id, auth.uid())
    )
  );

-- Purchase items -------------------------------------------------------------
drop policy if exists "Members read purchase_items" on public.purchase_items;
create policy "Members read purchase_items" on public.purchase_items
  for select using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.is_business_member(p.business_id, auth.uid())
    )
  );

drop policy if exists "Managers write purchase_items" on public.purchase_items;
create policy "Managers write purchase_items" on public.purchase_items
  for all using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id, auth.uid())
    )
  ) with check (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id, auth.uid())
    )
  );

-- Profile events -------------------------------------------------------------
drop policy if exists "Members read profile_events" on public.profile_events;
create policy "Members read profile_events" on public.profile_events
  for select using (public.can_manage_business(profile_id, auth.uid()));

drop policy if exists "Anyone records published profile_events" on public.profile_events;
create policy "Anyone records published profile_events" on public.profile_events
  for insert to anon, authenticated with check (
    exists (
      select 1 from public.businesses b
      where b.id = profile_id and b.is_published = true
    )
  );

-- Kora Find Pro follows ------------------------------------------------------
drop policy if exists "Followers read own network" on public.business_follows;
create policy "Followers read own network" on public.business_follows
  for select using (user_id = auth.uid());

drop policy if exists "Followers add published businesses" on public.business_follows;
create policy "Followers add published businesses" on public.business_follows
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.is_published = true
    )
  );

drop policy if exists "Followers remove own follows" on public.business_follows;
create policy "Followers remove own follows" on public.business_follows
  for delete using (user_id = auth.uid());

-- ============================================================================
-- Triggers
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
  tables text[] := array[
    'profiles', 'businesses', 'customers', 'suppliers', 'products', 'sales',
    'expenses', 'purchases', 'subscriptions'
  ];
begin
  foreach table_name in array tables loop
    execute format('drop trigger if exists set_%s_updated_at on public.%I', table_name, table_name);
    execute format(
      'create trigger set_%s_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name, table_name
    );
  end loop;
end $$;

-- Create a profile whenever Supabase Auth creates a user, including the
-- first_name / last_name metadata sent by the register form.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles as p (id, email, first_name, last_name, full_name, phone, country)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'first_name', ''),
    nullif(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(trim(concat_ws(' ', new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data ->> 'last_name')), '')
    ),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'country', '')
  )
  on conflict (id) do update set
    email = coalesce(excluded.email, p.email),
    first_name = coalesce(p.first_name, excluded.first_name),
    last_name = coalesce(p.last_name, excluded.last_name),
    full_name = coalesce(p.full_name, excluded.full_name),
    phone = coalesce(p.phone, excluded.phone),
    country = coalesce(p.country, excluded.country);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for accounts that existed before this SQL was applied.
insert into public.profiles (id, email, first_name, last_name, full_name)
select
  u.id,
  u.email,
  nullif(u.raw_user_meta_data ->> 'first_name', ''),
  nullif(u.raw_user_meta_data ->> 'last_name', ''),
  coalesce(
    nullif(u.raw_user_meta_data ->> 'full_name', ''),
    nullif(trim(concat_ws(' ', u.raw_user_meta_data ->> 'first_name', u.raw_user_meta_data ->> 'last_name')), '')
  )
from auth.users u
on conflict (id) do nothing;

-- Every business gets its owner in the team table automatically.
create or replace function public.handle_new_business()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.business_members (business_id, user_id, role, accepted_at)
  values (new.id, new.owner_id, 'owner', now())
  on conflict (business_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

drop trigger if exists on_business_created on public.businesses;
create trigger on_business_created
  after insert on public.businesses
  for each row execute function public.handle_new_business();

-- Verification status is display-only for signed-in users: an owner may move a
-- listing from 'unverified' to 'pending' (request a review) but can never mark
-- their own business as verified. Requests without a JWT — the Supabase SQL
-- editor or the service role — are trusted, which is how the Kora team sets
-- 'verified' / 'rejected'.
create or replace function public.guard_business_verification()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.verification_status is distinct from old.verification_status then
    if auth.uid() is null then
      return new;
    end if;
    if new.verification_status = 'pending' and old.verification_status = 'unverified' then
      return new;
    end if;
    new.verification_status = old.verification_status;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_business_verification on public.businesses;
create trigger guard_business_verification
  before update on public.businesses
  for each row execute function public.guard_business_verification();

-- ============================================================================
-- Profile insights RPCs
-- ============================================================================
create or replace function public.get_profile_insights(
  p_profile_id uuid,
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_previous_start timestamptz,
  p_previous_end timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.can_manage_business(p_profile_id, auth.uid()) then
    raise exception 'You do not have access to this business.';
  end if;

  select jsonb_build_object(
    'profileViews', coalesce(views.count, 0),
    'uniqueVisitors', coalesce(visitors.count, 0),
    'actions', coalesce(actions.count, 0),
    'avgTimeOnProfile', coalesce(avg_dwell.avg_ms, 0),
    'viewsChange', case when prev_views.count > 0
      then round(((views.count - prev_views.count)::numeric / prev_views.count) * 100, 1)
      else null end,
    'visitorsChange', case when prev_visitors.count > 0
      then round(((visitors.count - prev_visitors.count)::numeric / prev_visitors.count) * 100, 1)
      else null end,
    'actionsChange', case when prev_actions.count > 0
      then round(((actions.count - prev_actions.count)::numeric / prev_actions.count) * 100, 1)
      else null end
  )
  into v_result
  from (
    select count(*) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_start_time and p_end_time
      and event_type = 'view'
  ) views
  cross join (
    select count(distinct session_id) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_start_time and p_end_time
      and event_type = 'view'
  ) visitors
  cross join (
    select count(*) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_start_time and p_end_time
      and event_type in ('click', 'product_view', 'follow', 'share', 'contact')
  ) actions
  cross join (
    select avg(dwell_ms) as avg_ms from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_start_time and p_end_time
      and dwell_ms is not null
  ) avg_dwell
  cross join (
    select count(*) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_previous_start and p_previous_end
      and event_type = 'view'
  ) prev_views
  cross join (
    select count(distinct session_id) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_previous_start and p_previous_end
      and event_type = 'view'
  ) prev_visitors
  cross join (
    select count(*) as count from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_previous_start and p_previous_end
      and event_type in ('click', 'product_view', 'follow', 'share', 'contact')
  ) prev_actions;

  return v_result;
end;
$$;

-- date_bin() replaces TimescaleDB's time_bucket(); no extra extension needed.
create or replace function public.get_profile_time_series(
  p_profile_id uuid,
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_bucket_interval interval
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.can_manage_business(p_profile_id, auth.uid()) then
    raise exception 'You do not have access to this business.';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'timestamp', bucket,
      'views', coalesce(view_count, 0),
      'uniqueVisitors', coalesce(visitor_count, 0)
    )
    order by bucket
  )
  into v_result
  from (
    select
      date_bin(p_bucket_interval, occurred_at, timestamptz '2000-01-01 00:00:00+00') as bucket,
      count(*) as view_count,
      count(distinct session_id) as visitor_count
    from public.profile_events
    where profile_id = p_profile_id and occurred_at between p_start_time and p_end_time
      and event_type = 'view'
    group by 1
  ) subquery;

  return coalesce(v_result, '[]'::jsonb);
end;
$$;

grant execute on function public.get_profile_insights(uuid, timestamptz, timestamptz, timestamptz, timestamptz) to authenticated;
grant execute on function public.get_profile_time_series(uuid, timestamptz, timestamptz, interval) to authenticated;

-- ============================================================================
-- Storage: business logos
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-logos',
  'business-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Business logos are publicly readable" on storage.objects;
create policy "Business logos are publicly readable" on storage.objects
  for select using (bucket_id = 'business-logos');

drop policy if exists "Users upload their own business logos" on storage.objects;
create policy "Users upload their own business logos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own business logos" on storage.objects;
create policy "Users update their own business logos" on storage.objects
  for update to authenticated using (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete their own business logos" on storage.objects;
create policy "Users delete their own business logos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

commit;

-- ============================================================================
-- Setup checklist (do this in the Dashboard, not in SQL):
-- 1. Authentication → Providers → Email: enable Email provider.
-- 2. Authentication → URL Configuration → Site URL: your deployed app URL.
--    Add http://localhost:3000 (and http://localhost:5173) to Redirect URLs
--    for local password reset / email confirmation.
-- 3. Copy the project URL and PUBLISHABLE key into .env:
--      VITE_SUPABASE_URL=https://<project>.supabase.co
--      VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
--    Never put the service_role / secret key in the frontend.
-- ============================================================================
