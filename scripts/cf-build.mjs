// Builds the site for Cloudflare Workers with the public settings of wrangler.jsonc, so the browser
// code and the running Worker cannot disagree. A variable that is already set wins (local tries).
import { spawnSync } from "node:child_process";
import { unstable_readConfig } from "wrangler";

const { vars } = unstable_readConfig({ config: "wrangler.jsonc" });
const { status } = spawnSync("opennextjs-cloudflare", ["build"], {
  stdio: "inherit",
  env: { ...vars, ...process.env },
});
process.exit(status ?? 1);
