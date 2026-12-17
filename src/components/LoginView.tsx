"use client";

import {
  AlertCircle,
  ArrowRight,
  Lock,
  ShieldCheck,
  Snowflake,
  UserCheck,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export interface LoginEmployeeOption {
  employee_code: string;
  name: string;
  role_title: string;
  department: string;
}

interface LoginViewProps {
  employees: LoginEmployeeOption[];
  supabaseReady: boolean;
}

export function LoginView({ employees, supabaseReady }: LoginViewProps) {
  const router = useRouter();
  const [selectedCode, setSelectedCode] = useState<string>("CG-009");
  const [credRole, setCredRole] = useState<"manager" | "employee">("manager");
  const [credCode, setCredCode] = useState<string>("CG-009");
  const [password, setPassword] = useState<string>("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(payload: Record<string, unknown>, actionKey: string) {
    setError(null);
    setLoadingAction(actionKey);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: { role: "manager" | "employee" };
      };

      if (!res.ok) {
        setError(data.error || "Sign-in failed. Please verify your configuration.");
        return;
      }

      if (data.user?.role === "manager") {
        router.push("/manager");
      } else {
        router.push("/employee");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  function handleCredentialSubmit(e: FormEvent) {
    e.preventDefault();
    submitLogin(
      {
        mode: "credentials",
        role: credRole,
        employeeCode: credRole === "employee" ? credCode : undefined,
        password,
      },
      "credentials"
    );
  }

  const priyaOption = employees.find((e) => e.employee_code === "CG-009");

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C5C] text-white shadow-sm">
            <Snowflake className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Crystal People (Lite)
              </h1>
              <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-[#0E7490]">
                Cold-Chain Internal
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Monthly performance check-ins for Crystal Group&apos;s 20-member warehouse team
            </p>
          </div>
        </div>
      </div>

      {!supabaseReady && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Supabase environment variables not detected</p>
            <p className="mt-0.5 text-amber-800">
              Add your server-side Supabase URL and secret key to{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code>, and run{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">supabase/schema.sql</code> +{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">supabase/seed.sql</code> before
              signing in.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Quick Demo Access */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E7490]">
            <ShieldCheck className="h-4 w-4" />
            <span>Quick Demo Access</span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">
            Explore with one click
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Jump straight into the December 2026 review cycle (16/20 completed, 4 pending) or
            inspect an employee&apos;s personal feedback timeline.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => submitLogin({ mode: "demo-manager" }, "demo-manager")}
              disabled={loadingAction !== null}
              className="flex w-full items-center justify-between rounded-xl bg-[#0F4C5C] px-4 py-3.5 text-left text-white shadow-xs transition hover:bg-[#0B3B47] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div>
                <p className="text-sm font-semibold">Enter as Manager</p>
                <p className="text-xs text-cyan-100">
                  Full team dashboard, review drawer &amp; AI Hidden Problems Finder
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() =>
                submitLogin(
                  { mode: "demo-employee", employeeCode: "CG-009" },
                  "demo-priya"
                )
              }
              disabled={loadingAction !== null}
              className="flex w-full items-center justify-between rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-3.5 text-left text-slate-900 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div>
                <p className="text-sm font-semibold text-[#0F4C5C]">
                  View as Employee (Sample — {priyaOption?.name ?? "Priya Sharma"})
                </p>
                <p className="text-xs text-slate-600">
                  CG-009 · Dispatch Coordinator · See 4-month personal trend &amp; feedback
                </p>
              </div>
              <UserCheck className="h-5 w-5 shrink-0 text-[#0E7490]" />
            </button>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <label
              htmlFor="employee-switcher"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Test any of the 20 employees</span>
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                id="employee-switcher"
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
              >
                {employees.map((emp) => (
                  <option key={emp.employee_code} value={emp.employee_code}>
                    {emp.employee_code} — {emp.name} ({emp.department})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  submitLogin(
                    { mode: "demo-employee", employeeCode: selectedCode },
                    "demo-select"
                  )
                }
                disabled={loadingAction !== null}
                className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingAction === "demo-select" ? "Opening..." : "View Employee"}
              </button>
            </div>
          </div>
        </section>

        {/* Standard Credential Login */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Lock className="h-4 w-4" />
            <span>Credential Sign-In</span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">
            Sign in with password
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Use demo credentials configured in your environment variables.
          </p>

          <form onSubmit={handleCredentialSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-slate-700">Role</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCredRole("manager")}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    credRole === "manager"
                      ? "border-[#0F4C5C] bg-[#0F4C5C] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Manager
                </button>
                <button
                  type="button"
                  onClick={() => setCredRole("employee")}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    credRole === "employee"
                      ? "border-[#0F4C5C] bg-[#0F4C5C] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Employee
                </button>
              </div>
            </div>

            {credRole === "employee" && (
              <div>
                <label
                  htmlFor="cred-emp-code"
                  className="block text-xs font-medium text-slate-700"
                >
                  Employee Code
                </label>
                <input
                  id="cred-emp-code"
                  type="text"
                  value={credCode}
                  onChange={(e) => setCredCode(e.target.value)}
                  placeholder="CG-009"
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="cred-password"
                className="block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="cred-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  credRole === "manager"
                    ? "Enter manager password"
                    : "Enter employee password"
                }
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <button
              type="submit"
              disabled={loadingAction !== null}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loadingAction === "credentials" ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-medium text-slate-700">Demo session note</p>
            <p className="mt-1 leading-relaxed">
              Sessions use a signed <code className="text-slate-800">HttpOnly</code> cookie.
              Production deployments should replace this with Supabase Auth and per-user RLS
              policies.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
