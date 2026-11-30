# Main Net desk — clone status

**Repo:** https://github.com/canoydario847-cloud/main-net  
**As of:** 2026-11-30  
**Verdict:** the previously missing modules listed below have been restored. A clean `npm install && npm run typecheck` should resolve the import graph.

## What is on `main`

- Desk UI (`src/components/mainnet/*`) — networks, tape, cost, trace, detail
- Live snapshot model (`src/mainnet/*`)
- Preview host bridge, embedder origin, path prefix
- Shared SQL client (`src/lib/db.ts`) and migration helpers
- Auth client, gates, middleware, isolation, verify, PGLite dialect
- App-data readiness / login helpers
- Vite config, package.json (`main-net`), install-page template

## Previously missing (now restored)

| Path | Status |
| --- | --- |
| `scripts/grok-pwa-shared.mjs` | restored |
| `scripts/sign-out-plan.mjs` | restored |
| `src/lib/auth/server.ts` | restored |
| `src/lib/auth/popup.server.ts` | restored |
| `src/lib/auth/gate-session.server.ts` | restored |
| `src/lib/auth/gate-identity.server.ts` | restored |
| `src/lib/auth/preview.ts` | restored (env-only; no secrets) |
| `src/lib/app-data/client.server.ts` | restored |

## Notes

- `preview.ts` only reads env vars — never commit a real client secret.
- Auth is controlled by `VITE_AUTH_ENABLED`. The template default is often `"false"` (dev user). Set it to anything other than `"false"` for real sign-in.
- Optional / non-blocking: multiplayer `p2p.ts`, browser smoke scripts, brand-check, package-lock.

## Verify

```bash
npm install
npm run typecheck
npm run build
```
