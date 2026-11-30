/**
 * Dev helper: assert auth env invariants.
 * Invoked by `npm run check:auth`. Safe no-op when app-env is absent.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const appEnvPath = join(root, ".grok", "app-env.json");

function main() {
  if (!existsSync(appEnvPath)) {
    console.log("[check-auth] no .grok/app-env.json — skip");
    return;
  }
  let env;
  try {
    env = JSON.parse(readFileSync(appEnvPath, "utf8"));
  } catch (err) {
    console.error("[check-auth] failed to parse app-env.json:", err);
    process.exitCode = 1;
    return;
  }
  const enabled = env.VITE_AUTH_ENABLED;
  if (enabled === "false") {
    console.log("[check-auth] auth disabled (dev user path)");
    return;
  }
  console.log("[check-auth] auth enabled — ensure BETTER_AUTH_SECRET / broker env in deploy");
}

main();
