import { NextResponse } from "next/server";
import { buildManagerDirectory } from "@/lib/analytics";
import { getServerSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { DEFAULT_REVIEW_MONTH, getMonthWindow, getPreviousMonth } from "@/lib/months";
import { AiMonthlySummarySchema, MonthKeySchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  AiSummaryEnvelope,
  EmployeeRecord,
  ManagerDashboardResponse,
  ReviewRecord,
} from "@/lib/types";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const requestedMonth = searchParams.get("month") ?? DEFAULT_REVIEW_MONTH;
  const monthParse = MonthKeySchema.safeParse(requestedMonth);

  if (!monthParse.success) {
    return NextResponse.json(
      { error: monthParse.error.issues[0]?.message ?? "Invalid month parameter." },
      { status: 400 }
    );
  }

  const reviewMonth = monthParse.data;
  const monthWindow = getMonthWindow(reviewMonth, 2);

  try {
    const supabase = getSupabaseAdmin();

    const [employeesRes, reviewsRes, aiSummaryRes] = await Promise.all([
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

    if (employeesRes.error) {
      return NextResponse.json(
        { error: "Failed to load employees from Supabase." },
        { status: 500 }
      );
    }
    if (reviewsRes.error) {
      return NextResponse.json(
        { error: "Failed to load reviews from Supabase." },
        { status: 500 }
      );
    }

    const employees = (employeesRes.data ?? []) as EmployeeRecord[];
    const reviews = (reviewsRes.data ?? []) as ReviewRecord[];

    const {
      directory,
      reviewedCount,
      pendingCount,
      teamAvg,
      prevTeamAvg,
      biggestDeptShift,
    } = buildManagerDirectory(employees, reviews, reviewMonth);

    let aiSummary: AiSummaryEnvelope | null = null;
    if (aiSummaryRes.data) {
      const parsedSummary = AiMonthlySummarySchema.safeParse(
        aiSummaryRes.data.summary_json
      );
      if (parsedSummary.success) {
        aiSummary = {
          summary: parsedSummary.data,
          modelUsed: aiSummaryRes.data.model_used,
          generatedAt: aiSummaryRes.data.generated_at,
          reviewsSnapshotCount: aiSummaryRes.data.reviews_snapshot_count,
          cached: true,
          isOutdated: aiSummaryRes.data.reviews_snapshot_count !== reviewedCount,
        };
      }
    }

    const payload: ManagerDashboardResponse = {
      reviewMonth,
      previousMonth: getPreviousMonth(reviewMonth),
      totalEmployees: employees.length,
      reviewedCount,
      pendingCount,
      teamAvg,
      prevTeamAvg,
      biggestDeptShift,
      directory,
      aiSummary,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Unexpected error loading manager dashboard." },
      { status: 500 }
    );
  }
}
