/**
 * Shared PWA helpers used by both the Vite plugin (dev/preview) and the
 * Nitro middleware (deployed). Keep this dependency-free so both sides can
 * import it without pulling Node-only or browser-only modules.
 */

const DEFAULT_APP_NAME = "Main Net";
const THEME_COLOR = "#000000";

export function acceptsHtml(accept) {
  if (!accept) return true;
  return String(accept).includes("text/html") || String(accept).includes("*/*");
}

export function isDocumentPath(path) {
  if (!path || path === "/") return true;
  // Treat extension-less paths and .html as documents; skip assets/API.
  if (path.startsWith("/api/") || path.startsWith("/__grok/")) return false;
  const last = path.split("/").pop() ?? "";
  if (!last.includes(".")) return true;
  return last.endsWith(".html");
}

export function isInstallQuery(rawUrl) {
  try {
    const q = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?") + 1) : "";
    const params = new URLSearchParams(q);
    return params.get("install") === "1";
  } catch {
    return false;
  }
}

export function renderWebManifest(host) {
  const name = DEFAULT_APP_NAME;
  const origin = host ? `https://${String(host).split(",")[0].trim()}` : "";
  const manifest = {
    name,
    short_name: name,
    description: "Production desk for Bitcoin, Ethereum, Solana, and major EVM networks.",
    start_url: "/",
    display: "standalone",
    background_color: THEME_COLOR,
    theme_color: THEME_COLOR,
    icons: [
      {
        src: "/__grok/icon-180.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
  if (origin) {
    manifest.scope = origin + "/";
    manifest.id = origin + "/";
  }
  return JSON.stringify(manifest);
}

export function renderInstallPageHtml(template, { host, url }) {
  const name = DEFAULT_APP_NAME;
  const origin = host ? `https://${String(host).split(",")[0].trim()}` : "";
  const appUrl = origin + (url?.split("?")[0] || "/");
  return String(template)
    .replaceAll("{{APP_NAME}}", name)
    .replaceAll("{{APP_URL}}", appUrl);
}

export function snapshotOgIdentity(cwd) {
  // Build-time snapshot of site identity for OG tags. Safe defaults when
  // no site.json is present.
  return {
    site: {
      name: DEFAULT_APP_NAME,
      description:
        "Production desk for Bitcoin, Ethereum, Solana, and major EVM networks.",
      themeColor: THEME_COLOR,
    },
    cwd: cwd ?? process.cwd?.() ?? "",
  };
}

export function injectGrokPwaHead(html, { host, cwd, site } = {}) {
  const identity = site ?? snapshotOgIdentity(cwd).site;
  const tags = buildHeadTags(host, identity);
  if (html.includes("</head>")) {
    return html.replace("</head>", `${tags}\n</head>`);
  }
  return tags + html;
}

function buildHeadTags(host, site) {
  const name = site?.name ?? DEFAULT_APP_NAME;
  const description =
    site?.description ??
    "Production desk for Bitcoin, Ethereum, Solana, and major EVM networks.";
  const theme = site?.themeColor ?? THEME_COLOR;
  const origin = host ? `https://${String(host).split(",")[0].trim()}` : "";
  const lines = [
    `<link rel="manifest" href="/__grok/manifest.webmanifest" />`,
    `<meta name="theme-color" content="${theme}" />`,
    `<meta name="apple-mobile-web-app-capable" content="yes" />`,
    `<meta name="apple-mobile-web-app-status-bar-style" content="black" />`,
    `<meta name="apple-mobile-web-app-title" content="${escapeAttr(name)}" />`,
    `<link rel="apple-touch-icon" href="/__grok/icon-180.png" />`,
    `<meta property="og:title" content="${escapeAttr(name)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:type" content="website" />`,
  ];
  if (origin) {
    lines.push(`<meta property="og:url" content="${escapeAttr(origin + "/")}" />`);
  }
  return lines.join("\n    ");
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, "&")
    .replace(/"/g, """)
    .replace(/</g, "<")
    .replace(/>/g, ">");
}

/**
 * Streaming head injector used by both Vite and Nitro.
 * Pushes chunks, injects tags once at the first </head>, then passthrough.
 */
export function createHeadInjector({ host, cwd, site } = {}) {
  const tags = Buffer.from("\n    " + buildHeadTags(host, site ?? snapshotOgIdentity(cwd).site), "utf8");
  let buffer = Buffer.alloc(0);
  let done = false;
  const HEAD_CLOSE = Buffer.from("</head>", "utf8");

  return {
    push(chunk) {
      if (done) return [chunk];
      buffer = Buffer.concat([buffer, chunk]);
      const idx = buffer.indexOf(HEAD_CLOSE);
      if (idx === -1) {
        // Keep a small tail in case </head> straddles chunks.
        if (buffer.length > 64 * 1024) {
          const keep = buffer.subarray(buffer.length - 16);
          const out = buffer.subarray(0, buffer.length - 16);
          buffer = keep;
          return [out];
        }
        return [];
      }
      const before = buffer.subarray(0, idx);
      const after = buffer.subarray(idx);
      buffer = Buffer.alloc(0);
      done = true;
      return [before, tags, after];
    },
    flush() {
      if (buffer.length === 0) return [];
      const out = buffer;
      buffer = Buffer.alloc(0);
      if (!done) {
        done = true;
        return [tags, out];
      }
      return [out];
    },
  };
}
