# Backend setup (Supabase)

The site works without this (it falls back to built-in content and the form says "message us on Facebook").
These steps switch on the database, lead form, admin panel and stats. About 15 minutes.

## 1. Create the project
1. Sign up at https://supabase.com (free plan) and click **New project**.
2. Name: `brantsy`. Region: **Central EU (Frankfurt)** (closest to Tbilisi). Save the database password somewhere safe.

## 2. Create the tables
1. In the project: **SQL Editor → New query**.
2. Paste all of `supabase/schema.sql` → **Run**.
3. New query again: paste `supabase/seed.sql` → **Run** (adds today's packages and portfolio).

## 3. Connect the site
1. **Project Settings → API**: copy **Project URL** and the **anon public** key.
2. Put them in `js/config.js` (`supabaseUrl`, `supabaseAnonKey`). Commit and push.
   Never put the `service_role` key in the site.

## 4. Make yourself admin
1. **Authentication → Users → Add user → Create new user**: your email + a strong password, tick *Auto confirm*.
2. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up" (so nobody else can make an account).
3. Open `https://studio.brantsy.com/admin/` (or the GitHub Pages address), sign in. It shows one SQL line with your user id. Run it in SQL Editor, then click *I ran it*.

## 5. Telegram alert for new leads
1. In Telegram, open @BotFather, send `/newbot`, pick a name (e.g. BRANTSY Leads) and a username ending in `bot`. Copy the token.
2. Open your new bot and press **Start**.
3. Run `supabase/telegram.sql` in SQL Editor (once).
4. In SQL Editor run: `select vault.create_secret('YOUR_TOKEN', 'telegram_bot_token');`
5. Find your chat id (message @userinfobot, or ask Claude to read it from the bot) and run:
   `select vault.create_secret('YOUR_CHAT_ID', 'telegram_chat_id');`
Every new lead now arrives as a Telegram message. Secrets stay in Supabase Vault, never in the site code.

## 6. Email me new leads (optional, instead of or as well as Telegram)
1. Make a free account at https://resend.com, create an API key.
2. Install the Supabase CLI, then from this repo:
   ```
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set RESEND_API_KEY=re_xxx LEAD_EMAIL_TO=you@example.com WEBHOOK_SECRET=any-long-random-text
   supabase functions deploy notify-lead --no-verify-jwt
   ```
3. Supabase → **Database → Webhooks → Create**: table `leads`, event *Insert*, type *Supabase Edge Functions*, function `notify-lead`, add HTTP header `x-webhook-secret` = the same WEBHOOK_SECRET.
   Until you verify your own domain in Resend, emails come from `onboarding@resend.dev` and only reach the address you signed up with.

## Visitor details
Run `supabase/analytics.sql` once in SQL Editor (after `schema.sql`). It adds browser, system, device model, screen, language, time zone, country, scroll depth and time on page to `events`. Country comes from the request's country header; no IP address is stored. Until it is run, the sites keep saving visits with the old, smaller set of details.
Open any page with `?trk` added to the address to see on screen whether each visit was saved.

## Facebook ads tracking
Add this to the end of each ad's link: `?utm_source=facebook&utm_campaign=reel1` (change `reel1` per ad).
Stats → *Where visitors come from* then shows which ad brings people.

## What's where
| Path | What |
|---|---|

| `index.html` | Studio site: reads packages + portfolio from the database, sends leads, counts visits and clicks |
| `admin/index.html` | Admin: Leads, Orders (clients, payments), Portfolio, Packages, Stats |
| `js/config.js` | Supabase URL + anon key, Facebook link |
| `js/site.js` | Shared tracking + lead sending |
| `supabase/schema.sql` | Tables and security rules |
| `supabase/seed.sql` | Starting content |
| `supabase/functions/notify-lead` | Lead email |

## Security in one paragraph
Visitors can only *add* a lead or a visit and *read* published packages and portfolio. Everything else (leads, clients, orders, payments, stats) can be read or changed only by accounts listed in the `admins` table. A flood guard rejects more than 20 leads in 10 minutes, and the form has a hidden spam trap.
