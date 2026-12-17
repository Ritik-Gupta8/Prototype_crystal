import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth";
import { getDemoPasswords, isSupabaseConfigured } from "@/lib/env";
import { LoginRequestSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { EmployeeRecord, SessionUser } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = LoginRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login request." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase is not configured yet. Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.",
        },
        { status: 503 }
      );
    }

    const input = parsed.data;

    if (input.mode === "demo-manager") {
      const user: Omit<SessionUser, "exp"> = {
        role: "manager",
        name: "Warehouse Operations Manager",
      };
      const res = NextResponse.json({ user });
      return attachSessionCookie(res, user);
    }

    if (input.mode === "credentials" && input.role === "manager") {
      const { managerPassword } = getDemoPasswords();
      if (input.password !== managerPassword) {
        return NextResponse.json(
          { error: "Invalid manager password." },
          { status: 401 }
        );
      }

      const user: Omit<SessionUser, "exp"> = {
        role: "manager",
        name: "Warehouse Operations Manager",
      };
      const res = NextResponse.json({ user });
      return attachSessionCookie(res, user);
    }

    // Employee login (either quick demo or credential login)
    if (input.mode === "credentials" && input.role === "employee") {
      const { employeePassword } = getDemoPasswords();
      if (input.password !== employeePassword) {
        return NextResponse.json(
          { error: "Invalid employee password." },
          { status: 401 }
        );
      }
      if (!input.employeeCode?.trim()) {
        return NextResponse.json(
          { error: "Employee code is required (e.g. CG-009)." },
          { status: 400 }
        );
      }
    }

    const targetCode = (input.employeeCode?.trim() || "CG-009").toUpperCase();
    const supabase = getSupabaseAdmin();
    const { data: employee, error } = await supabase
      .from("employees")
      .select("id, employee_code, name, role_title, department, created_at")
      .eq("employee_code", targetCode)
      .maybeSingle<EmployeeRecord>();

    if (error) {
      return NextResponse.json(
        { error: "Unable to verify employee record." },
        { status: 500 }
      );
    }

    if (!employee) {
      return NextResponse.json(
        { error: `No employee found with code ${targetCode}.` },
        { status: 404 }
      );
    }

    const user: Omit<SessionUser, "exp"> = {
      role: "employee",
      employeeId: employee.id,
      employeeCode: employee.employee_code,
      name: employee.name,
      department: employee.department,
      roleTitle: employee.role_title,
    };

    const res = NextResponse.json({ user });
    return attachSessionCookie(res, user);
  } catch {
    return NextResponse.json(
      { error: "Unexpected error while signing in." },
      { status: 500 }
    );
  }
}
