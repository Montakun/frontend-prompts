import "server-only";
import { z } from "zod";

/** Settings the frontend needs on the server. Secrets live in the backend repo, never here. */
const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Where the Montaku backend runs. Server Components call it; /api/* is rewritten to it. */
  BACKEND_URL: z.url().default("http://localhost:4000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}

export const supabaseConfigured = () =>
  Boolean(env().NEXT_PUBLIC_SUPABASE_URL && env().NEXT_PUBLIC_SUPABASE_ANON_KEY);
