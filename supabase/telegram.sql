-- Telegram alert for every new lead. Run once in SQL Editor (after schema.sql).
-- Needs two Vault secrets: telegram_bot_token and telegram_chat_id (see SETUP.md).
-- Until both exist, the trigger does nothing.

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_lead_telegram()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  tok  text;
  chat text;
  msg  text;
begin
  select decrypted_secret into tok  from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  select decrypted_secret into chat from vault.decrypted_secrets where name = 'telegram_chat_id'   limit 1;
  if tok is null or chat is null then return new; end if;

  msg := '⚡ New lead: ' || new.name
      || case when new.business <> '' then E'\nBusiness: ' || new.business else '' end
      || case when new.phone    <> '' then E'\nPhone: '    || new.phone    else '' end
      || case when new.package  <> '' then E'\nPackage: '  || new.package  else '' end
      || case when new.message  <> '' then E'\n\n'         || new.message  else '' end
      || case when new.utm_source <> '' or new.utm_campaign <> ''
              then E'\n\nFrom: ' || trim(new.utm_source || ' ' || new.utm_campaign) else '' end;

  perform net.http_post(
    url     := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    body    := jsonb_build_object('chat_id', chat, 'text', msg),
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
  return new;
exception when others then
  return new; -- never block a lead because the alert failed
end $$;

revoke all on function public.notify_lead_telegram() from public, anon, authenticated;

drop trigger if exists leads_telegram on public.leads;
create trigger leads_telegram after insert on public.leads
  for each row execute function public.notify_lead_telegram();
