import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";

/**
 * Next's data cache (`revalidate` in src/server/backend.ts) lives in R2, with a copy in the
 * Cloudflare location that serves the visitor. No page is regenerated on a timer (every page is
 * dynamic) and nothing calls revalidateTag, so no queue and no tag cache are needed.
 */
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "short-lived" }),
});
