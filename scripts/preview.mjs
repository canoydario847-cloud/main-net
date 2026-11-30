/**
 * Lightweight preview process helper.
 * `npm run preview:restart` / `preview:stop` — outside the Grok platform this
 * just prints guidance; the real control plane lives in the host environment.
 */

const cmd = process.argv[2] ?? "help";

if (cmd === "restart" || cmd === "stop") {
  console.log(`[preview] ${cmd}: no local preview daemon managed by this script.`);
  console.log("Use: npm run preview   (vite preview on 127.0.0.1:8081)");
  process.exit(0);
}

console.log("Usage: node scripts/preview.mjs <restart|stop>");
process.exit(1);
