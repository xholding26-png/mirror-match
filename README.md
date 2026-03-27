# ⚔️ Mirror Match

Real-time debate arena. Get matched with a random opponent. Same prompt. 60 seconds. The community decides who wins.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the SQL Editor
3. Copy your project URL and anon key

### 2. Environment

```bash
cp .env.local.example .env.local
# Edit .env.local with your Supabase credentials
```

### 3. Run

```bash
pnpm install  # or npm install
pnpm dev      # or npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- 🔐 Email auth (Supabase Auth)
- ⚔️ Real-time matchmaking queue
- ⏱️ 60-second answer timer
- 🗳️ Anonymous community voting (24h)
- 🏆 Tournament bracket view
- 📊 ELO-based leaderboard
- 🎨 Dark premium UI with violet/indigo accents

## Tech

Next.js 14 (App Router) · Tailwind CSS · Supabase (Auth + Postgres + RLS)
