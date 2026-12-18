function assertServer(): void {
  if (typeof window !== "undefined") {
    throw new Error("Server-only environment module accessed in the browser.");
  }
}

export function isSupabaseConfigured(): boolean {
  assertServer();
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export function getSupabaseConfig(): { url: string; secretKey: string } {
  assertServer();
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!rawUrl || !secretKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variables."
    );
  }

  let url = rawUrl.replace(/\/+$/, "");
  try {
    // Normalize if someone pasted the full Data API URL (e.g. https://ref.supabase.co/rest/v1/)
    url = new URL(rawUrl).origin;
  } catch {
    // Keep trimmed value if not a standard URL
  }

  return { url, secretKey };
}

export function getGeminiConfig(): { apiKey: string | null; model: string } {
  assertServer();
  return {
    apiKey: process.env.GEMINI_API_KEY?.trim() || null,
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
  };
}

export function getDemoPasswords(): {
  managerPassword: string;
  employeePassword: string;
} {
  assertServer();
  return {
    managerPassword: process.env.DEMO_MANAGER_PASSWORD?.trim() || "crystal-manager-2026",
    employeePassword: process.env.DEMO_EMPLOYEE_PASSWORD?.trim() || "crystal-team-2026",
  };
}

export function getAuthCookieSecret(): string {
  assertServer();
  return (
    process.env.AUTH_COOKIE_SECRET?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    "crystal-people-lite-local-demo-secret"
  );
}
