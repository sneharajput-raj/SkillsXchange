# SkillsXchange

Peer-to-peer skill exchange platform built with **React + Vite + Tailwind CSS** and powered exclusively by **Supabase (PostgreSQL + PostgREST)**.

## Project Structure

- `frontend/` — React + Vite application and Supabase backend service (`frontend/supabaseBackend.js` & `frontend/src/utils/supabaseClient.js`)
- `api/` — Vercel Serverless Function entry (`api/index.mjs`) serving all `/api/v1/*` routes in production
- `vercel.json` — Vercel build, SPA routing, security headers, and `/api/v1/*` rewrite configuration
- `supabase/` — Supabase PostgreSQL schema (`supabase/schema.sql`) and CLI config (`supabase/config.toml`)
- `SUPABASE_SETUP_GUIDE.md` — Step-by-step Supabase + Vercel setup guide

## Quick Start (Local)

1. Run `supabase/schema.sql` in your Supabase project's **SQL Editor**.
2. Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run the app:
   ```bash
   npm run dev
   ```

## Deploy Free on Vercel (3 Steps)

1. Push this repository to **GitHub**.
2. Open [vercel.com/new](https://vercel.com/new) and import the repository (leave Root Directory as `./` — `vercel.json` handles build, `frontend/dist` output, and `/api/v1/*` serverless routing automatically).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` / publishable key
4. Click **Deploy** — both the React frontend and `/api/v1/*` Supabase API go live together on one HTTPS domain.