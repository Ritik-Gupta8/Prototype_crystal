import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { buildAiPromptSnapshot } from "@/lib/analytics";
import { getServerSession } from "@/lib/auth";
import { getGeminiConfig, isSupabaseConfigured } from "@/lib/env";
import { getMonthWindow } from "@/lib/months";
import {
  AI_MONTHLY_SUMMARY_JSON_SCHEMA,
  AiMonthlySummarySchema,
  MonthlySummaryRequestSchema,
} from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  AiMonthlySummary,
  AiSummaryEnvelope,
  EmployeeRecord,
  ReviewRecord,
} from "@/lib/types";

const SYSTEM_INSTRUCTION = `You are an operations-savvy HR analyst assisting a warehouse manager at Crystal Group, an Indian cold-chain logistics facility (20 employees across Cold Room A, Cold Room B, Dispatch, Inventory, and Quality Control).

Your job is to analyze the supplied deterministic monthly performance snapshot (current month + up to 2 prior months) and return strictly structured JSON.

Hard accuracy rules:
1. Only reference facts, scores, employee codes, names, departments, and comments explicitly present in the supplied JSON. NEVER invent numbers, incidents, or employee names.
2. Use the exact deterministic numbers from the JSON for previousAvg and currentAvg.
3. Look across ALL employees and departments for shared operational themes or repeated phrases (for example: shift handovers, equipment wait times, temperature checks, dispatch delays). Understand both English and light Hinglish phrases (such as "late hota hai" or "roz confusion aur delay").
4. Clearly distinguish systemic process issues (tag as "process_issue") from individual effort drops ("individual_effort") and positive momentum ("positive_trend").
5. For each employee in needsAttention (pick employees with the clearest multi-month score drops or critical score drops), write 2 calm, curious, non-blaming 1-on-1 check-in questions in everyday English suitable for a warehouse supervisor.
6. For brightSpots, highlight 2-3 standout consistent top performers or steady climbers with concrete evidence from the snapshot.`;

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { status?: number; code?: number; message?: string };
  if (anyErr.status === 429 || anyErr.code === 429) return true;
  const msg = String(anyErr.message ?? "").toUpperCase();
  return msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("QUOTA");
}

function isTransientModelUnavailable(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { status?: number; code?: number; name?: string; message?: string };
  if (
    anyErr.name === "TimeoutError" ||
    anyErr.name === "AbortError" ||
    anyErr.status === 503 ||
    anyErr.code === 503 ||
    anyErr.status === 404 ||
    anyErr.code === 404
  ) {
    return true;
  }
  const msg = String(anyErr.message ?? "").toUpperCase();
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("HIGH DEMAND") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("ABORT") ||
    msg.includes("TIMEOUT")
  );
}

function parseJsonSafely(text: string | undefined): unknown {
  if (!text) return null;
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

async function generateValidatedSummary(
  apiKey: string,
  primaryModel: string,
  snapshot: ReturnType<typeof buildAiPromptSnapshot>
): Promise<{ summary: AiMonthlySummary; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey });
  const basePrompt = `Analyze this deterministic monthly review snapshot for ${snapshot.reviewMonthLabel} and produce the JSON summary:\n\n${JSON.stringify(snapshot)}`;

  const candidateModels = Array.from(
    new Set([primaryModel, "gemini-3.5-flash-lite", "gemini-3.5-flash"])
  );

  let lastParseFailure = "";
  let lastModelError: unknown = null;

  for (const candidateModel of candidateModels) {
    const timeoutMs = candidateModel === "gemini-3.5-flash-lite" ? 25000 : 15000;
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const prompt =
          attempt === 0
            ? basePrompt
            : `${basePrompt}\n\nPrevious attempt failed JSON schema validation (${lastParseFailure}). Return ONLY valid JSON matching the schema with all required fields.`;

        const response = await ai.models.generateContent({
          model: candidateModel,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseJsonSchema: AI_MONTHLY_SUMMARY_JSON_SCHEMA,
            temperature: 0.2,
            abortSignal: AbortSignal.timeout(timeoutMs),
          },
        });

        const parsedJson = parseJsonSafely(response.text);
        const validated = AiMonthlySummarySchema.safeParse(parsedJson);

        if (validated.success) {
          return { summary: validated.data, modelUsed: candidateModel };
        }

        lastParseFailure = validated.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
      }
      throw new Error(`MALFORMED_AI_OUTPUT:${lastParseFailure}`);
    } catch (err) {
      if (isTransientModelUnavailable(err)) {
        lastModelError = err;
        continue;
      }
      throw err;
    }
  }

  throw lastModelError ?? new Error("GEMINI_MODELS_UNAVAILABLE");
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "manager") {
    return NextResponse.json({ error: "Manager access required." }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = MonthlySummaryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request body." },
      { status: 400 }
    );
  }

  const { reviewMonth, forceRefresh } = parsed.data;
  const monthWindow = getMonthWindow(reviewMonth, 2);

  try {
    const supabase = getSupabaseAdmin();

    const [employeesRes, reviewsRes, cachedRes] = await Promise.all([
      supabase
        .from("employees")
        .select("id, employee_code, name, role_title, department, created_at")
        .order("employee_code", { ascending: true }),
      supabase
        .from("reviews")
        .select(
          "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at"
        )
        .in("review_month", monthWindow),
      supabase
        .from("ai_summaries")
        .select("review_month, reviews_snapshot_count, summary_json, model_used, generated_at")
        .eq("review_month", reviewMonth)
        .maybeSingle(),
    ]);

    if (employeesRes.error || reviewsRes.error) {
      return NextResponse.json(
        { error: "Failed to load review history from Supabase." },
        { status: 500 }
      );
    }

    const employees = (employeesRes.data ?? []) as EmployeeRecord[];
    const reviews = (reviewsRes.data ?? []) as ReviewRecord[];
    const currentMonthReviewsCount = reviews.filter(
      (r) => r.review_month === reviewMonth
    ).length;

    // Serve cache when fresh and not force-refreshed
    if (cachedRes.data && !forceRefresh) {
      const cachedParsed = AiMonthlySummarySchema.safeParse(cachedRes.data.summary_json);
      if (
        cachedParsed.success &&
        cachedRes.data.reviews_snapshot_count === currentMonthReviewsCount
      ) {
        const envelope: AiSummaryEnvelope = {
          summary: cachedParsed.data,
          modelUsed: cachedRes.data.model_used,
          generatedAt: cachedRes.data.generated_at,
          reviewsSnapshotCount: cachedRes.data.reviews_snapshot_count,
          cached: true,
          isOutdated: false,
        };
        return NextResponse.json(envelope);
      }
    }

    if (currentMonthReviewsCount === 0) {
      return NextResponse.json(
        {
          error:
            "No reviews have been recorded for this month yet. Save at least one review first.",
        },
        { status: 400 }
      );
    }

    const { apiKey, model } = getGeminiConfig();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing on the server. Add it to .env.local to enable Monthly Team Summary analysis.",
        },
        { status: 503 }
      );
    }

    const snapshot = buildAiPromptSnapshot(employees, reviews, reviewMonth);
    const { summary, modelUsed } = await generateValidatedSummary(
      apiKey,
      model,
      snapshot
    );
    const generatedAt = new Date().toISOString();

    const { error: saveError } = await supabase.from("ai_summaries").upsert(
      {
        review_month: reviewMonth,
        reviews_snapshot_count: currentMonthReviewsCount,
        summary_json: summary,
        model_used: modelUsed,
        generated_at: generatedAt,
      },
      { onConflict: "review_month" }
    );

    if (saveError) {
      return NextResponse.json(
        { error: "Generated summary, but failed to persist cache in Supabase." },
        { status: 500 }
      );
    }

    const envelope: AiSummaryEnvelope = {
      summary,
      modelUsed,
      generatedAt,
      reviewsSnapshotCount: currentMonthReviewsCount,
      cached: false,
      isOutdated: false,
    };

    return NextResponse.json(envelope);
  } catch (err) {
    if (isRateLimitError(err)) {
      return NextResponse.json(
        {
          error:
            "Gemini API rate limit reached (HTTP 429). Wait a moment and retry — your dashboard and saved reviews remain unaffected.",
        },
        { status: 429 }
      );
    }

    if (isTransientModelUnavailable(err)) {
      return NextResponse.json(
        {
          error:
            "Gemini models are temporarily experiencing high demand (HTTP 503). Please wait a moment and retry.",
        },
        { status: 503 }
      );
    }

    if (err instanceof Error && err.message.startsWith("MALFORMED_AI_OUTPUT:")) {
      return NextResponse.json(
        {
          error:
            "The AI model returned an unexpected format. Please retry the analysis.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to generate AI summary right now. Please verify GEMINI_API_KEY and try again.",
      },
      { status: 502 }
    );
  }
}
