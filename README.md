# Abdulaziz & Fatima Wedding Website

One-page mobile-format wedding website with an interactive envelope gate, countdown, invitation card, scratch-a-heart date reveal, story video, event schedule, Surah Ar-Rum (30:21), and a Goodwill Messages guestbook.

## Deploying to Vercel or Netlify

The frontend calls `/api/wishes` (`GET` and `POST`), which works out of the box on both **Vercel** (`api/wishes.js`) and **Netlify** (`netlify/functions/wishes.js` via `netlify.toml`).

For persistent wishes across all visitors in production, add **either** of these free environment variable pairs in your Vercel or Netlify project settings:

### Option A: Upstash Redis (Recommended, zero schema setup)
1. Create a free Redis database at Upstash.
2. Add these environment variables:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

### Option B: Supabase
1. Create a table named `wishes` with columns:
   - `id` (uuid or int8, primary key)
   - `name` (text)
   - `message` (text)
   - `created_at` (timestamptz, default `now()`)
2. Add these environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

When opened locally without a server, the guestbook automatically falls back to `localStorage` so you can test submitting and viewing messages right away.
