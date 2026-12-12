# SkillsXchange — 100% Supabase Setup Guide

SkillsXchange ka poora backend **sirf Supabase (PostgreSQL + PostgREST)** par chalta hai. Koi alag Java, Spring Boot, ya MySQL server setup karne ki zaroorat nahi hai.

---

## Step 1: Supabase Project Create Karein

1. **[https://supabase.com](https://supabase.com)** par jayein aur Sign In / Sign Up karein.
2. **"New Project"** par click karein:
   - **Name**: `SkillsXchange`
   - **Database Password**: Ek strong password set karein.
   - **Region**: Apne sabse paas wala region chunein (jaise `South Asia (Mumbai)`).
3. **"Create new project"** par click karein (~1–2 minute me project ready ho jayega).

---

## Step 2: Database Tables & Seed Data Run Karein (`/supabase/schema.sql`)

1. Supabase Dashboard ke left sidebar me **SQL Editor** par click karein.
2. **"New query"** par click karein.
3. Project ke **`/supabase/schema.sql`** file ka poora SQL code copy karke paste karein aur **"Run"** dabayein.
4. `"Success. No rows returned"` aane ka matlab aapke saare SkillsXchange tables (`users`, `student_profiles`, `skills`, `swap_requests`, `skill_sessions`, `credit_wallets`, `reviews`, `chat_messages`, `notifications`, `skillsxchange_app_state`) aur initial skills database me create ho gaye hain.

---

## Step 3: Sirf 2 Environment Variables Copy Karein

Supabase Dashboard me jayein: **Project Settings (⚙️) → API** (ya **Data API**)

| Variable Name | Supabase Dashboard Path | Example Value |
| :--- | :--- | :--- |
| **`VITE_SUPABASE_URL`** | **Project Settings (⚙️) → API → Project URL** | `https://abcdefghijklmnop.supabase.co` |
| **`VITE_SUPABASE_ANON_KEY`** | **Project Settings (⚙️) → API → Project API Keys (`anon` `public`)** | `eyJhbGciOiJIUzI1NiIsInR5...` |

*(Optional: Agar aap server-side sync ke liye RLS bypass key use karna chahein, toh hosting server ke private env me `SUPABASE_SERVICE_ROLE_KEY` set kar sakte hain — ise kabhi `VITE_` se prefix na karein.)*

---

## Step 4: Project Me Connect Karein

1. `frontend/` folder ke andar **`frontend/.env.local`** file banayein:

```env
VITE_APP_NAME=SkillsXchange
VITE_SUPABASE_URL=https://apna-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=apna_anon_public_key_yahan_paste_karein
```

2. Project run karein:
```bash
npm run dev
```

Bas itna hi! Ab aapke sabhi users, profiles, skills, swaps, sessions, chats, notifications, aur skill credits seedha aapke **Supabase PostgreSQL database** me save aur sync honge.

---

## Step 5: Vercel Par Free Deploy Karein (Frontend + API)

Project me `vercel.json` aur `api/index.mjs` pehle se ready hain:

1. Is repo ko apne **GitHub** par push karein.
2. **[https://vercel.com/new](https://vercel.com/new)** par jakar GitHub repo import karein (**Root Directory** ko `./` hi rehne dein).
3. **Environment Variables** section me sirf ye 2 values add karein:
   - `VITE_SUPABASE_URL` → aapka Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` → aapka Supabase publishable / anon key
4. **Deploy** par click karein — 1 minute me aapki live HTTPS site ready ho jayegi.
