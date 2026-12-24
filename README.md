# Herwhispers

Next.js admin dashboard and Telegram bot for Herwhispers.

## Local setup

Requires Node.js 22+ and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d   # Postgres on localhost:5433
npm run db:setup       # create tables and seed reference data
npm run dev            # http://localhost:3000
```

Admins sign in with their Supabase account (Supabase → Authentication → Users). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env`.

Every account in the Supabase project can open the dashboard, so turn off public sign-ups (Authentication → Sign In / Providers → "Allow new users to sign up") and create admin accounts by hand.

To run the Telegram bot locally, use a separate test bot from @BotFather: put its token in `TELEGRAM_BOT_TOKEN` and run `npm run bot:dev`. That command deletes the bot's webhook, so never run it with the production token.

## Telegram bot in production

In production Telegram sends updates to `/api/telegram/webhook`. Pick a random string for `TELEGRAM_WEBHOOK_SECRET`, set it in the deployment's environment, and register the webhook with the same value:

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://<your-domain>/api/telegram/webhook" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

The webhook answers 503 until both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set.

After changing the privacy notice in `telegram/privacy.ts`, run `npm run bot:profile` to update the bot's description.

## Database

`prisma/schema.prisma` is the source of truth for the schema. `npm run db:setup` applies it to the database in `DATABASE_URL` and loads `prisma/seed.sql`, so it works the same against a hosted database (Neon, Supabase).

The other `prisma/*.sql` files are changes that were applied by hand to the existing hosted database. A fresh database does not need them.

## Student data

The bot and dashboard use student IDs and university affiliation; they do not
collect or display students' names, Telegram usernames, or phone numbers.

The Amharic assessment title is required by the database schema. If applying
the schema manually to another database, run `prisma/add_amharic_support.sql`
after confirming existing assessments have Amharic titles.

## Pickup demo (simulated)

`/demo/pickup` is a standalone, simulated walk-through: request a pickup code, redeem it at a desk with no internet, and read an aggregate report that hides small groups. It uses made-up data held in the browser tab and does not touch the bot, the dashboard or the database. The logic is in `lib/pickupDemo.ts`; run its tests with `npm test`.
