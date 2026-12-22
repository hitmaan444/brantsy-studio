-- BRANTSY backend schema for Supabase (Postgres).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: tables use "if not exists", policies are dropped and recreated.

create extension if not exists pgcrypto;

-- ───────────── Admins ─────────────
-- Only users listed here can see leads, clients, orders and stats.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ───────────── Public content (shown on the site) ─────────────
create table if not exists public.packages (
  id           uuid primary key default gen_random_uuid(),
  sort         int  not null default 0,
  name         text not null,
  price        text not null,            -- e.g. '400 ₾' or '1,000–2,000 ₾'
  price_prefix text not null default '', -- e.g. 'from '
  price_suffix text not null default '', -- e.g. '/month'
  delivery     text not null default '', -- e.g. '1–2 days'
  bar          int  not null default 50 check (bar between 0 and 100),
  blurb        text not null default '',
  tag          text not null default '', -- e.g. 'MOST PICKED'
  highlight    boolean not null default false,
  published    boolean not null default true,
  updated_at   timestamptz not null default now()
);

create table if not exists public.portfolio (
  id         uuid primary key default gen_random_uuid(),
  sort       int  not null default 0,
  title      text not null,
  kind       text not null default '',
  tag        text not null default 'Concept' check (tag in ('Client','Concept')),
  url        text not null default '',
  art        text not null default '',  -- big words on the card; use | for a line break
  bg         text not null default '#111111',
  fg         text not null default '#f6ecd6',
  published  boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ───────────── Leads (from the site form) ─────────────
create table if not exists public.leads (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name) between 1 and 120),
  business   text not null default '' check (char_length(business) <= 160),
  phone      text not null default '' check (char_length(phone) <= 40),
  contact    text not null default '' check (char_length(contact) <= 160), -- Facebook name, email…
  package    text not null default '' check (char_length(package) <= 60),
  message    text not null default '' check (char_length(message) <= 2000),
  source     text not null default '' check (char_length(source) <= 300),
  utm_source   text not null default '' check (char_length(utm_source) <= 100),
  utm_campaign text not null default '' check (char_length(utm_campaign) <= 100),
  status     text not null default 'new' check (status in ('new','contacted','won','lost')),
  notes      text not null default ''
);

-- ───────────── Clients, orders, payments (admin only) ─────────────
create table if not exists public.clients (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null,
  business   text not null default '',
  phone      text not null default '',
  email      text not null default '',
  facebook   text not null default '',
  notes      text not null default '',
  lead_id    uuid references public.leads(id) on delete set null
);

create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  client_id   uuid not null references public.clients(id) on delete cascade,
  title       text not null default '',
  package     text not null default '',
  price       numeric(10,2) not null default 0,
  status      text not null default 'brief'
              check (status in ('brief','design','build','review','live','paused','cancelled')),
  start_date  date,
  due_date    date,
  live_url    text not null default '',
  care_monthly numeric(10,2) not null default 0,
  notes       text not null default ''
);

create table if not exists public.payments (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  amount     numeric(10,2) not null check (amount <> 0),
  paid_on    date not null default current_date,
  note       text not null default ''
);

-- ───────────── Visit stats ─────────────
create table if not exists public.events (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  session      text not null default '' check (char_length(session) <= 40),
  type         text not null check (type in ('view','click','lead')),
  page         text not null default '' check (char_length(page) <= 200),
  label        text not null default '' check (char_length(label) <= 120),
  referrer     text not null default '' check (char_length(referrer) <= 300),
  utm_source   text not null default '' check (char_length(utm_source) <= 100),
  utm_campaign text not null default '' check (char_length(utm_campaign) <= 100),
  device       text not null default '' check (device in ('','mobile','desktop'))
);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists leads_created_idx  on public.leads  (created_at desc);
create index if not exists orders_client_idx  on public.orders (client_id);
create index if not exists payments_order_idx on public.payments (order_id);

-- Keep updated_at fresh
create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists packages_touch on public.packages;
create trigger packages_touch before update on public.packages for each row execute function public.touch();
drop trigger if exists portfolio_touch on public.portfolio;
create trigger portfolio_touch before update on public.portfolio for each row execute function public.touch();

-- Simple flood guard: at most 20 leads in 10 minutes across the whole site.
create or replace function public.lead_flood_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.leads where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Too many requests, try again later';
  end if;
  return new;
end $$;
drop trigger if exists leads_flood on public.leads;
create trigger leads_flood before insert on public.leads for each row execute function public.lead_flood_guard();

-- ───────────── Row level security ─────────────
alter table public.admins    enable row level security;
alter table public.packages  enable row level security;
alter table public.portfolio enable row level security;
alter table public.leads     enable row level security;
alter table public.clients   enable row level security;
alter table public.orders    enable row level security;
alter table public.payments  enable row level security;
alter table public.events    enable row level security;

-- admins: a signed-in user can see only their own row (so the panel can check access)
drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select to authenticated using (user_id = auth.uid());

-- packages & portfolio: anyone reads published rows, admins do everything
drop policy if exists packages_read on public.packages;
create policy packages_read on public.packages for select to anon, authenticated using (published or public.is_admin());
drop policy if exists packages_admin on public.packages;
create policy packages_admin on public.packages for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists portfolio_read on public.portfolio;
create policy portfolio_read on public.portfolio for select to anon, authenticated using (published or public.is_admin());
drop policy if exists portfolio_admin on public.portfolio;
create policy portfolio_admin on public.portfolio for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- leads: anyone can send one (as 'new', no notes); only admins read or change them
drop policy if exists leads_insert on public.leads;
create policy leads_insert on public.leads for insert to anon, authenticated with check (status = 'new' and notes = '');
drop policy if exists leads_admin on public.leads;
create policy leads_admin on public.leads for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- clients, orders, payments: admins only
drop policy if exists clients_admin on public.clients;
create policy clients_admin on public.clients for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists orders_admin on public.orders;
create policy orders_admin on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists payments_admin on public.payments;
create policy payments_admin on public.payments for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- events: anyone can record one; only admins read them
drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to anon, authenticated with check (true);
drop policy if exists events_admin on public.events;
create policy events_admin on public.events for select to authenticated using (public.is_admin());
drop policy if exists events_admin_del on public.events;
create policy events_admin_del on public.events for delete to authenticated using (public.is_admin());

-- ───────────── API access (table-level; row rules above still apply) ─────────────
grant usage on schema public to anon, authenticated;
grant select on public.packages, public.portfolio to anon;
grant insert on public.leads, public.events to anon;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.packages, public.portfolio, public.leads,
  public.clients, public.orders, public.payments to authenticated;
grant select, insert, delete on public.events to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Note: the site inserts leads/events without reading them back ("returning=minimal"),
-- so anonymous visitors never get read access to anything private.

-- Visitor details (browser, device, country, scroll depth, time on page): run supabase/analytics.sql after this file.
