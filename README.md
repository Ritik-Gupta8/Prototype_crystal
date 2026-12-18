# Crystal People (Lite)

Internal monthly performance check-in web application for **Crystal Group**, an Indian cold-chain warehouse facility with a 20-employee team across 5 operational departments (`Cold Room A`, `Cold Room B`, `Dispatch`, `Inventory`, and `Quality Control`).

## Architecture Overview

```
Browser (Client UI: /login, /manager, /employee)
   │  HttpOnly HMAC-signed cookie session
   ▼
Next.js 16 App Router Server & Route Handlers (src/app/api/**)
   ├── Supabase PostgreSQL (SUPABASE_URL + SUPABASE_SECRET_KEY)
   │     └── Row Level Security enabled on all tables with zero public policies
   └── Gemini API via @google/genai (GEMINI_API_KEY + GEMINI_MODEL)
         └── Deterministic TypeScript aggregation + cached summaries in ai_summaries
```

### Core Capabilities
- **Manager Console (`/manager`):**
  - Month selector (defaults to `December 2026`), completion progress bar (`16 / 20`), pending count (`4`), team average score, and largest month-over-month department shift.
  - **Monthly Team Summary:** Server-computed 3-month performance snapshot analyzed via Gemini (`@google/genai`), surfacing **Team Pulse**, **Needs Attention** (with expandable 1-on-1 check-in questions), **Hidden Operational Patterns** (English and Hinglish cross-team theme detection), and **Bright Spots**. Summaries are cached in `ai_summaries` and flagged as outdated whenever new reviews are added.
  - **Team Directory & Review Drawer:** Search by name or employee code, filter by `All` / `Pending` / `Reviewed` and department, responsive desktop table and mobile cards (`375px`+), previous 2 months of review context, thumb-friendly 1–5 rating buttons, and idempotent upserts via `PUT /api/reviews`.
- **Employee View (`/employee`):**
  - Personal summary card, 4-month Recharts line chart across `Output Quality`, `Attendance`, and `Teamwork`, and a reverse-chronological monthly feedback timeline.
- **Demo Authentication (`/login`):**
  - One-click **Enter as Manager**, **View as Employee (Sample — Priya Sharma)**, a 20-employee selector dropdown, and credential sign-in.

---

## Local Setup

### 1. Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project
- A [Google AI Studio / Gemini](https://aistudio.google.com/) API key

### 2. Install Dependencies
```bash
npm install
```

### 3. Initialize Database (`schema.sql` & `seed.sql`)
1. Open your Supabase project → **SQL Editor**.
2. Run [`supabase/schema.sql`](supabase/schema.sql) to create `employees`, `reviews`, and `ai_summaries`, enable RLS, and grant `service_role` table access.
3. Run [`supabase/seed.sql`](supabase/seed.sql) (idempotent) to populate 20 employees (`CG-001`..`CG-020`) and 4 months of check-in history (`Sep 2026`–`Dec 2026`, with 16/20 completed and 4 pending for December).

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your server-only keys:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `SUPABASE_URL` | Project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key (`sb_secret_...`) |
| `GEMINI_API_KEY` | Server-only Gemini API key |
| `GEMINI_MODEL` | Model name (recommended: `gemini-3.5-flash-lite`; defaults to `gemini-3.8-flash` with automatic fallback) |
| `DEMO_MANAGER_PASSWORD` | Password for Manager credential login (default: `crystal-manager-2026`) |
| `DEMO_EMPLOYEE_PASSWORD` | Password for Employee credential login (default: `crystal-team-2026`) |
| `AUTH_COOKIE_SECRET` | Random 32+ character secret for signing `HttpOnly` session cookies |

### 5. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Demo Credentials
- **Quick Demo:** Use **Enter as Manager** or **View as Employee (Sample — Priya Sharma)** on `/login`.
- **Credential Login Defaults:**
  - Manager password: `crystal-manager-2026`
  - Employee code + password: e.g. `CG-009` + `crystal-team-2026`

---

## Deploying to Vercel
1. Push your latest code to GitHub.
2. Import the repository in **Vercel** (Next.js framework preset is detected automatically).
3. Add the environment variables from `.env.example` under **Project Settings → Environment Variables** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `DEMO_MANAGER_PASSWORD`, `DEMO_EMPLOYEE_PASSWORD`, `AUTH_COOKIE_SECRET`).
4. Deploy and verify `/login`, `/manager`, and `/employee` in an Incognito browser window.
