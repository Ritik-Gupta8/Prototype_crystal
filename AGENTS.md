# AGENTS.md — Repository Conventions & Verification

## Architecture & Security Rules
- **Server-only secrets:** `SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` must only be read in server-side code (`src/lib/env.ts`, `src/app/api/**`, Server Components). Never prefix them with `NEXT_PUBLIC_` and never import them into `"use client"` components.
- **Database access:** All Supabase reads and writes must stay inside Next.js server-side Route Handlers (`src/app/api/**`) or Server Components using `getSupabaseAdmin()`. Keep RLS enabled on all tables with no public anon policies.
- **AI SDK:** Use `@google/genai` (never `@google/generative-ai`). Validate AI payloads with `zod` (`AiMonthlySummarySchema`) before storing in `ai_summaries`.
- **Resilience:** Missing `GEMINI_API_KEY` or HTTP 429 errors must never block viewing `/manager`, `/employee`, or saving reviews via `PUT /api/reviews`.

## Verification Commands
Run these checks before finalizing any change:
```bash
npx tsc --noEmit
npm run lint
npm run build
```
Also verify that neither `SUPABASE_SECRET_KEY` nor `GEMINI_API_KEY` appears in any `"use client"` file.
