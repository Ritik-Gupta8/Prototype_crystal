# Crystal People (Lite)

Internal monthly performance check-in web application for **Crystal Group**, an Indian cold-chain warehouse facility with a 20-employee team across 5 operational departments (`Cold Room A`, `Cold Room B`, `Dispatch`, `Inventory`, and `Quality Control`).

## Architecture Overview

```
Browser (Client Components: /login, /manager, /employee)
   │  HttpOnly HMAC-signed cookie session
   ▼
Next.js 16 App Router Server & Route Handlers (src/app/api/**)
   ├── Supabase PostgreSQL (SUPABASE_URL + SUPABASE_SECRET_KEY)
   │     └── RLS enabled on all tables with zero public/anon policies
   └── Gemini API via @google/genai (GEMINI_API_KEY + GEMINI_MODEL)
         └── Deterministic TS pre-aggregation + DB caching in ai_summaries
```

### Key Features
- **Manager Console (`/manager`):**
  - Month selector (defaults to **December 2026**), completion progress bar (`16 / 20`), pending count (`4`), team average score, and largest month-over-month department shift.
  - **Monthly Team Summary (Hidden Problems Finder):** Server-computed 3-month snapshot analyzed by Gemini (`@google/genai`), surfacing **Team Pulse**, **Needs Attention** (with expandable calm 1-on-1 check-in questions), **Hidden Operational Patterns** (English + Hinglish cross-team theme detection), and **Bright Spots**. Cached in `ai_summaries` and flagged as outdated when new reviews are saved.
  - **Team Directory & Slide-Over Review Drawer:** Search, status filter (`All` / `Pending` / `Reviewed`), department filter, mobile card layout (`375px`+), previous 2 months of review context, thumb-friendly **1–5 pill buttons**, and idempotent upsert via `PUT /api/reviews`.
- **Employee View (`/employee`):**
  - Personal summary card, 4-month Recharts line chart across `Output Quality`, `Attendance`, and `Teamwork`, and reverse-chronological monthly feedback timeline with pending empty-state handling.
- **Zero-Friction Demo Login (`/login`):**
  - One-click **"Enter as Manager"**, **"View as Employee (Sample — Priya Sharma)"**, 20-employee selector dropdown, and credential login.

---

## Local Setup

### 1. Prerequisites
- Node.js `20+` (tested on `v22.19.0`)
- A free [Supabase](https://supabase.com) project
- A [Google AI Studio / Gemini API](https://aistudio.google.com/) key

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Supabase Schema & Seed Data
1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Paste and run [`supabase/seed.sql`](supabase/seed.sql) (idempotent; safe to re-run).
   - Seeds 20 Indian employees (`CG-001`..`CG-020`) across 5 departments.
   - Seeds 20/20 reviews for Sep, Oct, Nov 2026 and 16/20 reviews for Dec 2026 (4 pending).
   - Plants realistic patterns: 4 `Cold Room A` workers mentioning 6 AM handover / loading-bay temperature check delays (including light Hinglish), 2 score drops (`Priya Sharma` `CG-009` and `Arjun Patel` `CG-006`), and 3 bright spots (`Ananya Iyer`, `Neha Kulkarni`, `Karthik Reddy`).

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your server-only secrets:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Your Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Supabase secret API key (`sb_secret_...`, **not** legacy `service_role` and never `NEXT_PUBLIC_`) |
| `GEMINI_API_KEY` | Gemini API key from Google AI Studio (server-only) |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.8-flash` (can set `gemini-4-hydrogen` or `gemini-3.5-flash-lite`) |
| `DEMO_MANAGER_PASSWORD` | Password for Manager credential login (default `crystal-manager-2026`) |
| `DEMO_EMPLOYEE_PASSWORD` | Password for Employee credential login (default `crystal-team-2026`) |
| `AUTH_COOKIE_SECRET` | Optional 32+ char secret for signing demo session cookies |

### 5. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Demo Credentials
- **Quick Demo Buttons:** Use **"Enter as Manager"** or **"View as Employee (Sample — Priya Sharma)"** on `/login`.
- **Credential Login Defaults (overridable via `.env.local`):**
  - Manager password: `crystal-manager-2026`
  - Employee code + password: e.g. `CG-009` + `crystal-team-2026`

---

## Vercel Deployment
1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel** (Next.js preset detected automatically).
3. Add all environment variables from `.env.example` into **Vercel Project Settings → Environment Variables** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `DEMO_MANAGER_PASSWORD`, `DEMO_EMPLOYEE_PASSWORD`, `AUTH_COOKIE_SECRET`).
4. Deploy and verify `/login`, `/manager`, and `/employee` in an Incognito browser window.
