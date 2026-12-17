# Crystal People (Lite) — One-Page Technical Document

## 1. System Architecture
Crystal People (Lite) uses a strict server-mediated Next.js 16 (App Router) architecture so neither Supabase credentials nor Gemini keys ever reach the browser:

```
Browser (Client UI)
  │  Signed HttpOnly cookie (HMAC-SHA256)
  ▼
Next.js Route Handlers (src/app/api/**)
  ├── GET  /api/manager/dashboard   ──► Supabase (employees, 3-mo reviews, ai_summaries)
  ├── PUT  /api/reviews             ──► Supabase upsert on (employee_id, review_month)
  ├── POST /api/ai/monthly-summary  ──► TS deterministic pre-aggregation ──► Gemini (@google/genai)
  └── GET  /api/employee/timeline   ──► Supabase (strictly scoped to session.employeeId)
```

## 2. Database Schema & Integrity (`supabase/schema.sql`)
- **`employees`:** `id` (UUID PK), `employee_code` (`CG-001`..`CG-020`, unique), `name`, `role_title`, `department` (`check` constraint across the 5 cold-chain departments).
- **`reviews`:** `id` (UUID PK), `employee_id` (FK cascade), `review_month` (`date`, constrained to 1st of month), integer ratings (`output_quality`, `attendance`, `teamwork` constrained `1..5`), non-empty `comment`, and `updated_at` trigger. A composite **`unique (employee_id, review_month)`** constraint guarantees idempotent `PUT /api/reviews` upserts with zero duplicate monthly entries.
- **`ai_summaries`:** `review_month` (unique), `reviews_snapshot_count`, `summary_json` (`jsonb`), `model_used`, and `generated_at`.
- **RLS:** Enabled on all 3 tables with **zero** `anon` or public policies; browser clients cannot query Supabase directly.

## 3. Deterministic Pre-Aggregation + AI Caching Strategy
- **Zero LLM math:** Before calling Gemini (`gemini-3.8-flash` default via `@google/genai`), `src/lib/analytics.ts` computes exact monthly averages, month-over-month deltas, dimension deltas, department shifts, and completion counts in TypeScript. Database UUIDs are stripped from the prompt payload.
- **Structured Output & Validation:** Gemini is invoked with `responseMimeType: "application/json"` and `responseJsonSchema`, without an artificially small `maxOutputTokens` cap (preserving reasoning budget on thinking models), and validated strictly with `zod` (`AiMonthlySummarySchema`) before persisting.
- **Quota-Safe Caching:** `POST /api/ai/monthly-summary` checks `ai_summaries` first. If `reviews_snapshot_count` matches the current month's review count and `forceRefresh` is false, it returns the cached analysis instantly. Saving a new review changes the count, displaying an **"Outdated"** badge while keeping the dashboard and review workflows 100% functional even if Gemini is unconfigured or rate-limited (`429`).

## 4. Security Trade-Offs & Production Roadmap
- **Current Demo Auth vs. Production:** Demo access uses a lightweight HMAC-SHA256 signed `HttpOnly` cookie and environment-configured demo passwords so reviewers can test all 20 employees immediately. **Production should replace this** with Supabase Auth (OTP/SSO) and per-user RLS policies (`auth.uid()`) for defense-in-depth at the database layer.
- **AI Privacy Note:** Free-tier Gemini API requests may be subject to provider logging depending on billing tier; production deployments handling sensitive HR notes should use a paid enterprise/Vertex AI endpoint with zero data retention and PII redaction.
- **Next Milestones:** Audit log table (`review_audit_events`), manager role scoping per warehouse facility, and scheduled monthly reminders for pending check-ins.
