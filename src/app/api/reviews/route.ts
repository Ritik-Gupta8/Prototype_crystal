import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { UpsertReviewSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { ReviewRecord } from "@/lib/types";

export async function PUT(request: Request) {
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

  try {
    const body = await request.json().catch(() => null);
    const parsed = UpsertReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review payload." },
        { status: 400 }
      );
    }

    const { employeeId, reviewMonth, outputQuality, attendance, teamwork, comment } =
      parsed.data;

    const supabase = getSupabaseAdmin();

    const { data: employeeExists, error: empError } = await supabase
      .from("employees")
      .select("id")
      .eq("id", employeeId)
      .maybeSingle();

    if (empError) {
      return NextResponse.json(
        { error: "Failed to verify employee record." },
        { status: 500 }
      );
    }
    if (!employeeExists) {
      return NextResponse.json({ error: "Employee not found." }, { status: 404 });
    }

    const { data: savedReview, error: upsertError } = await supabase
      .from("reviews")
      .upsert(
        {
          employee_id: employeeId,
          review_month: reviewMonth,
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "employee_id,review_month",
        }
      )
      .select(
        "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at"
      )
      .single<ReviewRecord>();

    if (upsertError || !savedReview) {
      return NextResponse.json(
        { error: "Failed to save performance review." },
        { status: 500 }
      );
    }

    const [{ count: monthReviewCount }, { data: summaryMeta }] = await Promise.all([
      supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("review_month", reviewMonth),
      supabase
        .from("ai_summaries")
        .select("reviews_snapshot_count")
        .eq("review_month", reviewMonth)
        .maybeSingle(),
    ]);

    const currentCount = monthReviewCount ?? 0;
    const isAiSummaryOutdated = summaryMeta
      ? summaryMeta.reviews_snapshot_count !== currentCount
      : false;

    return NextResponse.json({
      review: savedReview,
      currentMonthReviewedCount: currentCount,
      isAiSummaryOutdated,
    });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error saving review." },
      { status: 500 }
    );
  }
}
