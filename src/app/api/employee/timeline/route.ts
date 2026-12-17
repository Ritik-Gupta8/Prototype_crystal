import { NextResponse } from "next/server";
import { computeReviewAverage, round2 } from "@/lib/analytics";
import { getServerSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import {
  DEFAULT_REVIEW_MONTH,
  formatMonthLabel,
  formatShortMonthLabel,
} from "@/lib/months";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  EmployeeRecord,
  EmployeeTimelinePoint,
  EmployeeTimelineResponse,
  ReviewRecord,
} from "@/lib/types";

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    let employeeQuery = supabase
      .from("employees")
      .select("id, employee_code, name, role_title, department, created_at");

    if (session.role === "employee") {
      // Strictly lock employee role to their own employee_id
      employeeQuery = employeeQuery.eq("id", session.employeeId!);
    } else {
      const { searchParams } = new URL(request.url);
      const code = (searchParams.get("employeeCode") || "CG-009").trim().toUpperCase();
      employeeQuery = employeeQuery.eq("employee_code", code);
    }

    const { data: employee, error: empError } =
      await employeeQuery.maybeSingle<EmployeeRecord>();

    if (empError) {
      return NextResponse.json(
        { error: "Failed to load employee profile." },
        { status: 500 }
      );
    }
    if (!employee) {
      return NextResponse.json({ error: "Employee not found." }, { status: 404 });
    }

    const { data: reviewsData, error: revError } = await supabase
      .from("reviews")
      .select(
        "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at"
      )
      .eq("employee_id", employee.id)
      .order("review_month", { ascending: false });

    if (revError) {
      return NextResponse.json(
        { error: "Failed to load employee review timeline." },
        { status: 500 }
      );
    }

    const reviews = (reviewsData ?? []) as ReviewRecord[];

    const timeline: EmployeeTimelinePoint[] = reviews.map((review) => ({
      reviewMonth: review.review_month,
      shortLabel: formatShortMonthLabel(review.review_month),
      monthLabel: formatMonthLabel(review.review_month),
      outputQuality: review.output_quality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      average: computeReviewAverage(review),
      comment: review.comment,
      createdAt: review.created_at,
      updatedAt: review.updated_at,
    }));

    const latest = timeline[0] ?? null;
    const prior = timeline[1] ?? null;

    const latestAverage = latest ? latest.average : null;
    const deltaFromPrevious =
      latest && prior ? round2(latest.average - prior.average) : null;

    const chartSeries = [...timeline]
      .reverse()
      .map((point) => ({
        month: point.shortLabel,
        outputQuality: point.outputQuality,
        attendance: point.attendance,
        teamwork: point.teamwork,
        average: point.average,
      }));

    const payload: EmployeeTimelineResponse = {
      employee,
      currentMonth: DEFAULT_REVIEW_MONTH,
      hasCurrentMonthReview: timeline.some(
        (point) => point.reviewMonth === DEFAULT_REVIEW_MONTH
      ),
      latestAverage,
      deltaFromPrevious,
      latestScores: latest
        ? {
            outputQuality: latest.outputQuality,
            attendance: latest.attendance,
            teamwork: latest.teamwork,
          }
        : null,
      timeline,
      chartSeries,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Unexpected error loading employee timeline." },
      { status: 500 }
    );
  }
}
