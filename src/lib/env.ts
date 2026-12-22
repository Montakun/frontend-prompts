import "server-only";
import { z } from "zod";

/**
 * Empty values (`NEXT_PUBLIC_SUPABASE_URL=` as in .env.example, or an empty build arg) mean unset.
 * So does "[SENSITIVE]": `vercel pull` writes it in CI for a value only the running site may read.
 */
const blankAsUnset = (env: Record<string, string | undefined>) =>
  Object.fromEntries(
    Object.entries(env).filter(
      ([, v]) => v !== undefined && !["", "[SENSITIVE]"].includes(v.trim()),
    ),
  );

/** Settings the frontend needs on the server. Secrets live in the backend repo, never here. */
export const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Where the Montakun backend runs. Server Components call it; src/proxy.ts forwards /api/* to it. */
  BACKEND_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:4000"),
  /** Standby backend, used while BACKEND_URL does not answer (src/lib/backend-pool.ts). */
  BACKEND_FALLBACK_URL: z.url({ protocol: /^https?$/ }).optional(),
  /** Same value as the backend's EDGE_SECRET (src/lib/edge.ts). Set it here first, then there. */
  EDGE_SECRET: z.string().min(32).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  /** Shown on /privacy and /terms for data and account requests. Unset: those pages point to Settings. */
  CONTACT_EMAIL: z.email().optional(),
  /**
   * Sign-in methods shown on /sign-in, comma separated: google, github, email. Production shows
   * Google only; each extra method must also be enabled in Supabase (email needs real SMTP).
   */
  SIGN_IN_PROVIDERS: z
    .string()
    .default("google")
    .transform((v) => [
      ...new Set(
        v
          .split(",")
          .map((p) => p.trim().toLowerCase())
          .filter((p): p is SignInProvider => (SIGN_IN_METHODS as readonly string[]).includes(p)),
      ),
    ]),
});

export const SIGN_IN_METHODS = ["google", "github", "email"] as const;
export type SignInProvider = (typeof SIGN_IN_METHODS)[number];

export type Env = z.infer<typeof envSchema>;

export const parseEnv = (env: Record<string, string | undefined>): Env =>
  envSchema.parse(blankAsUnset(env));

let cached: Env | undefined;
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

export const supabaseConfigured = () =>
  Boolean(env().NEXT_PUBLIC_SUPABASE_URL && env().NEXT_PUBLIC_SUPABASE_ANON_KEY);
