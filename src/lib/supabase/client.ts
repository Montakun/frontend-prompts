"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Browser client with the public anon key only (safe: RLS guards every table). */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createBrowserClient(url, key);
}
