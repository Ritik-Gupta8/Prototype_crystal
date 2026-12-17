import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./env";

let cachedClient: SupabaseClient | null = null;
let cachedKey = "";

export function getSupabaseAdmin(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseAdmin must only be called on the server.");
  }

  const { url, secretKey } = getSupabaseConfig();
  const cacheFingerprint = `${url}:${secretKey.slice(0, 12)}`;

  if (!cachedClient || cachedKey !== cacheFingerprint) {
    cachedClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedKey = cacheFingerprint;
  }

  return cachedClient;
}
