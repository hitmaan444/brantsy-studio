-- BRANTSY visitor details (Dec 2026).
-- Run once in Supabase: SQL Editor -> New query -> paste this whole file -> Run.
-- Safe to run again. Adds browser, system, phone model, screen, language, time zone,
-- country, scroll depth and time on page to the events table.
-- No IP address is stored: the country comes from the request's country header.

alter table public.events
  add column if not exists browser      text not null default '' check (char_length(browser) <= 60),
  add column if not exists os           text not null default '' check (char_length(os) <= 60),
  add column if not exists model        text not null default '' check (char_length(model) <= 80),
  add column if not exists screen       text not null default '' check (char_length(screen) <= 40),
  add column if not exists viewport     text not null default '' check (char_length(viewport) <= 20),
  add column if not exists lang         text not null default '' check (char_length(lang) <= 40),
  add column if not exists tz           text not null default '' check (char_length(tz) <= 60),
  add column if not exists country      text not null default '' check (char_length(country) <= 2),
  add column if not exists utm_medium   text not null default '' check (char_length(utm_medium) <= 100),
  add column if not exists utm_content  text not null default '' check (char_length(utm_content) <= 100),
  add column if not exists scroll       smallint check (scroll between 0 and 100),
  add column if not exists secs         int check (secs between 0 and 86400);

-- 'leave' rows carry the scroll depth and time on page; phones and tablets are told apart
alter table public.events drop constraint if exists events_type_check;
alter table public.events add constraint events_type_check check (type in ('view','click','lead','leave'));
alter table public.events drop constraint if exists events_device_check;
alter table public.events add constraint events_device_check check (device in ('','mobile','tablet','desktop'));

-- Country: taken from the country header the network adds to each request (two letters, e.g. GE, AE, GB).
-- Whatever the browser sends for country is ignored.
create or replace function public.events_country() returns trigger language plpgsql as $$
declare h json; c text := '';
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
    c := upper(coalesce(h->>'cf-ipcountry', h->>'x-vercel-ip-country', h->>'x-country-code', ''));
  exception when others then c := '';
  end;
  if c !~ '^[A-Z]{2}$' or c in ('XX','T1') then c := ''; end if;
  new.country := c;
  return new;
end $$;
drop trigger if exists events_country on public.events;
create trigger events_country before insert on public.events for each row execute function public.events_country();

create index if not exists events_session_idx on public.events (session);
