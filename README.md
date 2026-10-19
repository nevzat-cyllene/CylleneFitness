# CylleneFitness

Modern home dumbbell fitness SaaS — workouts, looping form demos, body metrics, practical nutrition. **TR + EN**.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Supabase Auth (email + Google) + Postgres RLS
- next-intl, TanStack Query, Framer Motion, Recharts

## Quick start

```bash
npm install
cp .env.example .env.local
# fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Open [http://localhost:3000/tr](http://localhost:3000/tr).

## Supabase setup (required once)

1. Open your Supabase project → **SQL Editor**
2. Paste and run [`supabase/migrations/001_initial.sql`](supabase/migrations/001_initial.sql)
3. **Authentication → URL configuration**
   - Site URL: your Vercel domain (and `http://localhost:3000` for local)
   - Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://YOUR_DOMAIN/auth/callback`
4. **Authentication → Providers → Google** (after deploy)
   - Add Google OAuth Client ID / Secret
   - Authorized redirect URI from Supabase Google provider screen

## Vercel deploy

1. Import this private GitHub repo in Vercel
2. Set env vars:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Deploy → add the production URL to Supabase redirect allow-list
4. Enable Google provider when ready

## Features (v1)

- Email + Google auth
- Onboarding (goal / level / days)
- 70+ dumbbell & bodyweight exercises with animated form demos
- Body map muscle filter
- Programs: Full Body, Upper/Lower, PPL, Core, Arms
- Live workout player (sets, rest timer, PR detection)
- Weekly weight / waist / height tracking + charts
- Practical nutrition (macros, water, meal templates — no food search yet)

## Security note

Never commit `.env.local`. Rotate any API keys that were pasted into chat.
