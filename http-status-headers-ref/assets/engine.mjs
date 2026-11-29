/**
 * HTTP Status & Security Headers Fix Hub — Pure ESM Calculation & Config Engine
 * Zero external dependencies. Runs identically in Node.js (>=18) and modern browsers.
 */

export const STATUS_CATALOG = [
  { code: 200, name: "OK", cls: "2xx", rfc: "RFC 9110 §15.3.1", cacheable: true, retryable: false, slug: "http-200-ok.html", summary: "Request succeeded; optimize Cache-Control, ETag, and Brotli/Gzip compression." },
  { code: 204, name: "No Content", cls: "2xx", rfc: "RFC 9110 §15.3.5", cacheable: false, retryable: false, slug: "http-204-no-content.html", summary: "Success with empty body; standard for CORS OPTIONS preflight and DELETE/PUT." },
  { code: 301, name: "Moved Permanently", cls: "3xx", rfc: "RFC 9110 §15.4.2", cacheable: true, retryable: false, slug: "http-301-moved-permanently.html", summary: "Permanent URL redirect passing SEO link equity; cached aggressively by browsers." },
  { code: 302, name: "Found", cls: "3xx", rfc: "RFC 9110 §15.4.3", cacheable: false, retryable: false, slug: "http-302-found.html", summary: "Temporary redirect that may convert POST to GET; use 307 when preserving method." },
  { code: 304, name: "Not Modified", cls: "3xx", rfc: "RFC 9110 §15.4.5", cacheable: true, retryable: false, slug: "http-304-not-modified.html", summary: "Conditional GET matched ETag or Last-Modified; client reuses cached representation." },
  { code: 307, name: "Temporary Redirect", cls: "3xx", rfc: "RFC 9110 §15.4.8", cacheable: false, retryable: false, slug: "http-307-temporary-redirect.html", summary: "Temporary redirect strictly preserving HTTP method and request body; also used by HSTS." },
  { code: 308, name: "Permanent Redirect", cls: "3xx", rfc: "RFC 9110 §15.4.9", cacheable: true, retryable: false, slug: "http-308-permanent-redirect.html", summary: "Permanent redirect preserving POST/PUT/PATCH methods for APIs and webhooks." },
  { code: 400, name: "Bad Request", cls: "4xx", rfc: "RFC 9110 §15.5.1", cacheable: false, retryable: false, slug: "http-400-bad-request.html", summary: "Malformed syntax, invalid JSON payload, bad Host header, or oversized cookies." },
  { code: 401, name: "Unauthorized", cls: "4xx", rfc: "RFC 9110 §15.5.2", cacheable: false, retryable: false, slug: "http-401-unauthorized.html", summary: "Missing, expired, or invalid authentication credentials (JWT, Bearer, API key)." },
  { code: 403, name: "Forbidden", cls: "4xx", rfc: "RFC 9110 §15.5.4", cacheable: false, retryable: false, slug: "http-403-forbidden.html", summary: "Server understood the request but refused authorization (WAF, RBAC, CORS, chmod)." },
  { code: 404, name: "Not Found", cls: "4xx", rfc: "RFC 9110 §15.5.5", cacheable: true, retryable: false, slug: "http-404-not-found.html", summary: "Resource not found; often caused by missing SPA fallback or Nginx try_files." },
  { code: 405, name: "Method Not Allowed", cls: "4xx", rfc: "RFC 9110 §15.5.6", cacheable: true, retryable: false, slug: "http-405-method-not-allowed.html", summary: "HTTP verb unsupported on endpoint; check OPTIONS preflight and Allow header." },
  { code: 408, name: "Request Timeout", cls: "4xx", rfc: "RFC 9110 §15.5.9", cacheable: false, retryable: true, slug: "http-408-request-timeout.html", summary: "Server closed idle connection before receiving complete request headers/body." },
  { code: 409, name: "Conflict", cls: "4xx", rfc: "RFC 9110 §15.5.10", cacheable: false, retryable: true, slug: "http-409-conflict.html", summary: "State conflict on target resource (duplicate key, stale ETag, race condition)." },
  { code: 413, name: "Content Too Large", cls: "4xx", rfc: "RFC 9110 §15.5.14", cacheable: false, retryable: false, slug: "http-413-content-too-large.html", summary: "Request payload exceeds Nginx client_max_body_size, API gateway, or Cloudflare cap." },
  { code: 415, name: "Unsupported Media Type", cls: "4xx", rfc: "RFC 9110 §15.5.16", cacheable: false, retryable: false, slug: "http-415-unsupported-media-type.html", summary: "Content-Type header does not match what the server expects (e.g. missing application/json)." },
  { code: 422, name: "Unprocessable Content", cls: "4xx", rfc: "RFC 9110 §15.5.21", cacheable: false, retryable: false, slug: "http-422-unprocessable-content.html", summary: "Syntactically valid payload failed semantic or schema validation rules." },
  { code: 429, name: "Too Many Requests", cls: "4xx", rfc: "RFC 6585 §4", cacheable: false, retryable: true, slug: "http-429-too-many-requests.html", summary: "Rate limit exceeded; honor Retry-After and implement jittered exponential backoff." },
  { code: 431, name: "Request Header Fields Too Large", cls: "4xx", rfc: "RFC 6585 §5", cacheable: false, retryable: false, slug: "http-431-request-header-fields-too-large.html", summary: "Cookies or JWT headers exceed Node.js 16KB or Nginx large_client_header_buffers limit." },
  { code: 451, name: "Unavailable For Legal Reasons", cls: "4xx", rfc: "RFC 7725 §3", cacheable: true, retryable: false, slug: "http-451-unavailable-for-legal-reasons.html", summary: "Access blocked due to legal demand, DMCA takedown, or regional geo-compliance." },
  { code: 500, name: "Internal Server Error", cls: "5xx", rfc: "RFC 9110 §15.6.1", cacheable: false, retryable: true, slug: "http-500-internal-server-error.html", summary: "Unhandled server exception, misconfigured .htaccess, or broken dependency." },
  { code: 502, name: "Bad Gateway", cls: "5xx", rfc: "RFC 9110 §15.6.3", cacheable: false, retryable: true, slug: "http-502-bad-gateway.html", summary: "Reverse proxy received invalid or empty response from upstream app server." },
  { code: 503, name: "Service Unavailable", cls: "5xx", rfc: "RFC 9110 §15.6.4", cacheable: false, retryable: true, slug: "http-503-service-unavailable.html", summary: "Origin overloaded or in maintenance mode; return Retry-After for crawlers and clients." },
  { code: 504, name: "Gateway Timeout", cls: "5xx", rfc: "RFC 9110 §15.6.5", cacheable: false, retryable: true, slug: "http-504-gateway-timeout.html", summary: "Upstream failed to respond before proxy_read_timeout or load balancer deadline." },
  { code: 520, name: "Web Server Returned an Unknown Error", cls: "5xx", rfc: "Cloudflare Edge", cacheable: false, retryable: true, slug: "http-520-cloudflare-unknown-error.html", summary: "Cloudflare received an unexpected reset, empty reply, or >16KB headers from origin." },
  { code: 521, name: "Web Server Is Down", cls: "5xx", rfc: "Cloudflare Edge", cacheable: false, retryable: true, slug: "http-521-cloudflare-web-server-down.html", summary: "Origin actively refused Cloudflare TCP connection on port 80/443 (firewall or crash)." },
  { code: 522, name: "Connection Timed Out", cls: "5xx", rfc: "Cloudflare Edge", cacheable: false, retryable: true, slug: "http-522-cloudflare-connection-timed-out.html", summary: "Cloudflare TCP handshake to origin timed out due to packet drop or blocked IP range." },
  { code: 524, name: "A Timeout Occurred", cls: "5xx", rfc: "Cloudflare Edge", cacheable: false, retryable: true, slug: "http-524-cloudflare-timeout-occurred.html", summary: "Origin connected but did not send HTTP response within Cloudflare's 100-second limit." },
];

function cleanTokens(raw) {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s).trim()).filter(Boolean);
  }
  return String(raw || "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function dedupe(arr) {
  return [...new Set(arr)];
}

/**
 * Filter HTTP status codes by search query and status class (all / 2xx / 3xx / 4xx / 5xx).
 */
export function searchStatusCodes(query = "", cls = "all") {
  const q = String(query || "").trim().toLowerCase();
  const c = String(cls || "all").trim().toLowerCase();
  return STATUS_CATALOG.filter((item) => {
    if (c !== "all" && item.cls.toLowerCase() !== c) return false;
    if (!q) return true;
    const hay = `${item.code} ${item.name} ${item.rfc} ${item.summary}`.toLowerCase();
    return hay.includes(q);
  });
}

/**
 * Build a Content-Security-Policy header and evaluate its security grade.
 */
export function buildCspHeader(options = {}) {
  const {
    defaultSrc = ["'self'"],
    scriptSrc = ["'self'"],
    styleSrc = ["'self'"],
    imgSrc = ["'self'", "data:", "https:"],
    connectSrc = ["'self'"],
    fontSrc = ["'self'"],
    frameAncestors = ["'none'"],
    objectSrc = ["'none'"],
    baseUri = ["'self'"],
    formAction = ["'self'"],
    upgradeInsecureRequests = true,
    reportOnly = false,
    reportTo = "",
    useStrictDynamic = false,
    nonceToken = "",
  } = options;

  const directives = [];
  const pushDir = (name, vals) => {
    const tokens = dedupe(cleanTokens(vals));
    if (tokens.length > 0) {
      directives.push(`${name} ${tokens.join(" ")}`);
    }
  };

  const scripts = dedupe(cleanTokens(scriptSrc));
  if (nonceToken && String(nonceToken).trim()) {
    const cleanNonce = String(nonceToken).trim().replace(/^'nonce-/, "").replace(/'$/, "");
    scripts.push(`'nonce-${cleanNonce}'`);
  }
  if (useStrictDynamic && !scripts.includes("'strict-dynamic'")) {
    scripts.push("'strict-dynamic'");
  }

  pushDir("default-src", defaultSrc);
  pushDir("script-src", scripts);
  pushDir("style-src", styleSrc);
  pushDir("img-src", imgSrc);
  pushDir("connect-src", connectSrc);
  pushDir("font-src", fontSrc);
  pushDir("object-src", objectSrc);
  pushDir("base-uri", baseUri);
  pushDir("form-action", formAction);
  pushDir("frame-ancestors", frameAncestors);

  if (upgradeInsecureRequests) {
    directives.push("upgrade-insecure-requests");
  }
  if (reportTo && String(reportTo).trim()) {
    directives.push(`report-to ${String(reportTo).trim()}`);
  }

  const headerName = reportOnly
    ? "Content-Security-Policy-Report-Only"
    : "Content-Security-Policy";
  const headerValue = directives.join("; ");

  const warnings = [];
  let score = 100;

  const scriptSet = new Set(scripts);
  if (scriptSet.has("'unsafe-inline'") && !useStrictDynamic) {
    warnings.push("script-src allows 'unsafe-inline', which weakens XSS protection. Prefer nonces or hashes.");
    score -= 25;
  }
  if (scriptSet.has("'unsafe-eval'")) {
    warnings.push("script-src allows 'unsafe-eval', enabling dynamic code execution risks.");
    score -= 20;
  }
  if (scriptSet.has("*") || cleanTokens(defaultSrc).includes("*")) {
    warnings.push("Wildcard '*' in default-src or script-src allows scripts from any origin.");
    score -= 30;
  }
  if (!cleanTokens(objectSrc).includes("'none'")) {
    warnings.push("Set object-src 'none' to block legacy Flash/plugin injection vectors.");
    score -= 10;
  }
  if (cleanTokens(frameAncestors).length === 0) {
    warnings.push("Missing frame-ancestors directive leaves the site exposed to clickjacking.");
    score -= 10;
  }
  if (cleanTokens(baseUri).length === 0) {
    warnings.push("Missing base-uri 'self' or 'none' allows <base> tag hijacking.");
    score -= 5;
  }
  if (reportOnly) {
    warnings.push("Report-Only mode logs violations without blocking attacks. Switch to enforcing CSP once verified.");
    score -= 5;
  }

  score = Math.max(0, Math.min(100, score));
  const grade =
    score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D";

  return {
    headerName,
    headerValue,
    directives,
    score,
    grade,
    warnings,
  };
}

/**
 * Build a Strict-Transport-Security (HSTS) header and validate hstspreload.org readiness.
 */
export function buildHstsHeader(options = {}) {
  const maxAgeRaw = Number(options.maxAge ?? 63072000);
  const maxAge = Number.isFinite(maxAgeRaw) && maxAgeRaw >= 0 ? Math.floor(maxAgeRaw) : 0;
  const includeSubDomains = Boolean(options.includeSubDomains ?? true);
  const preload = Boolean(options.preload ?? false);

  const parts = [`max-age=${maxAge}`];
  if (includeSubDomains) parts.push("includeSubDomains");
  if (preload) parts.push("preload");

  const issues = [];
  if (maxAge === 0) {
    issues.push("max-age=0 immediately disables HSTS in browsers (use only for emergency rollback).");
  } else if (maxAge < 31536000) {
    issues.push("max-age is below 1 year (31536000s); recommended minimum for production and preload is 31536000s (or 63072000s / 2 years).");
  }
  if (preload && !includeSubDomains) {
    issues.push("hstspreload.org requires includeSubDomains when preload is enabled.");
  }
  if (preload && maxAge < 31536000) {
    issues.push("hstspreload.org requires max-age >= 31536000 (1 year).");
  }

  const preloadEligible = maxAge >= 31536000 && includeSubDomains && preload;

  return {
    headerName: "Strict-Transport-Security",
    headerValue: parts.join("; "),
    maxAge,
    days: Math.round((maxAge / 86400) * 10) / 10,
    preloadEligible,
    issues,
  };
}

/**
 * Build CORS response headers and detect invalid browser combinations.
 */
export function buildCorsHeaders(options = {}) {
  const {
    origin = "https://app.example.com",
    methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders = ["Authorization", "Content-Type"],
    exposeHeaders = [],
    credentials = false,
    maxAge = 86400,
  } = options;

  const cleanOrigin = String(origin || "").trim() || "*";
  const cleanMethods = dedupe(cleanTokens(methods).map((m) => m.toUpperCase()));
  const cleanAllowHeaders = dedupe(cleanTokens(allowHeaders));
  const cleanExposeHeaders = dedupe(cleanTokens(exposeHeaders));
  const cleanMaxAge = Number.isFinite(Number(maxAge)) && Number(maxAge) >= 0 ? Math.floor(Number(maxAge)) : 0;

  const errors = [];
  const warnings = [];

  if (cleanOrigin === "*" && credentials) {
    errors.push(
      "INVALID CORS COMBINATION: Access-Control-Allow-Origin cannot be '*' when Access-Control-Allow-Credentials is true. Echo a validated specific origin instead."
    );
  }
  if (cleanOrigin !== "*" && !/^https?:\/\/[^/\s]+$/i.test(cleanOrigin)) {
    warnings.push("Origin should be a scheme + host (+ optional port) without a trailing slash, e.g. https://app.example.com.");
  }
  if (cleanAllowHeaders.includes("*") && credentials) {
    errors.push(
      "Access-Control-Allow-Headers cannot use wildcard '*' for credentialed requests; list explicit headers such as Authorization, Content-Type."
    );
  }
  if (cleanMaxAge > 86400) {
    warnings.push("Browsers cap Access-Control-Max-Age (Chromium caps at 7200s, Firefox at 86400s).");
  }

  const headers = {
    "Access-Control-Allow-Origin": cleanOrigin,
    "Access-Control-Allow-Methods": cleanMethods.join(", "),
  };

  if (cleanAllowHeaders.length > 0) {
    headers["Access-Control-Allow-Headers"] = cleanAllowHeaders.join(", ");
  }
  if (cleanExposeHeaders.length > 0) {
    headers["Access-Control-Expose-Headers"] = cleanExposeHeaders.join(", ");
  }
  if (credentials) {
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  if (cleanMaxAge > 0) {
    headers["Access-Control-Max-Age"] = String(cleanMaxAge);
  }
  if (cleanOrigin !== "*") {
    headers["Vary"] = "Origin";
  }

  return {
    headers,
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Build production-ready server/edge configuration snippets for Nginx, Cloudflare Workers,
 * Cloudflare Pages _headers, Apache, or Caddy.
 */
export function buildServerConfig(options = {}) {
  const {
    platform = "nginx",
    csp = "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; upgrade-insecure-requests",
    hsts = "max-age=63072000; includeSubDomains; preload",
    referrerPolicy = "strict-origin-when-cross-origin",
    permissionsPolicy = "camera=(), microphone=(), geolocation=()",
    frameOptions = "DENY",
    corsOrigin = "",
    corsCredentials = false,
    clientMaxBodySize = "25M",
    proxyReadTimeout = 120,
    spaFallback = false,
  } = options;

  const headerMap = {
    "Strict-Transport-Security": hsts,
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": frameOptions,
    "Referrer-Policy": referrerPolicy,
    "Permissions-Policy": permissionsPolicy,
  };

  if (corsOrigin && String(corsOrigin).trim()) {
    const cors = buildCorsHeaders({
      origin: corsOrigin,
      credentials: corsCredentials,
    });
    Object.assign(headerMap, cors.headers);
  }

  const entries = Object.entries(headerMap).filter(([, v]) => String(v || "").trim().length > 0);
  const p = String(platform || "nginx").toLowerCase();

  if (p === "nginx") {
    const lines = [
      "# Nginx Security Headers & Upstream Stability Snippet",
      `client_max_body_size ${clientMaxBodySize};`,
      `proxy_read_timeout ${Number(proxyReadTimeout) || 120}s;`,
      "server_tokens off;",
      "",
    ];
    for (const [k, v] of entries) {
      lines.push(`add_header ${k} "${v.replace(/"/g, '\\"')}" always;`);
    }
    if (spaFallback) {
      lines.push("", "location / {", "    try_files $uri $uri/ /index.html;", "}");
    }
    if (corsOrigin) {
      lines.push(
        "",
        "if ($request_method = 'OPTIONS') {",
        "    return 204;",
        "}"
      );
    }
    return { platform: "nginx", filename: "security-headers.conf", content: lines.join("\n") };
  }

  if (p === "cloudflare-worker") {
    const setLines = entries
      .map(([k, v]) => `    headers.set(${JSON.stringify(k)}, ${JSON.stringify(v)});`)
      .join("\n");
    const content = [
      "// Cloudflare Worker — Security & CORS Response Header Injector",
      "export default {",
      "  async fetch(request, env, ctx) {",
      ...(corsOrigin
        ? [
            "    if (request.method === 'OPTIONS') {",
            "      const preflight = new Headers();",
            setLines.replace(/^    headers\./gm, "      preflight."),
            "      return new Response(null, { status: 204, headers: preflight });",
            "    }",
          ]
        : []),
      "    const response = await fetch(request);",
      "    const headers = new Headers(response.headers);",
      setLines,
      "    headers.delete('X-Powered-By');",
      "    return new Response(response.body, {",
      "      status: response.status,",
      "      statusText: response.statusText,",
      "      headers,",
      "    });",
      "  },",
      "};",
    ].join("\n");
    return { platform: "cloudflare-worker", filename: "worker.js", content };
  }

  if (p === "cloudflare-headers") {
    const lines = ["# Cloudflare Pages _headers", "/*"];
    for (const [k, v] of entries) {
      lines.push(`  ${k}: ${v}`);
    }
    return { platform: "cloudflare-headers", filename: "_headers", content: lines.join("\n") };
  }

  if (p === "apache") {
    const lines = ["# Apache .htaccess Security Headers", "<IfModule mod_headers.c>"];
    for (const [k, v] of entries) {
      lines.push(`  Header always set ${k} "${v.replace(/"/g, '\\"')}"`);
    }
    lines.push("  Header unset X-Powered-By", "</IfModule>");
    return { platform: "apache", filename: ".htaccess", content: lines.join("\n") };
  }

  if (p === "caddy") {
    const lines = ["# Caddyfile Security Headers", "header {"];
    for (const [k, v] of entries) {
      lines.push(`    ${k} "${v.replace(/"/g, '\\"')}"`);
    }
    lines.push("    -Server", "    -X-Powered-By", "}");
    return { platform: "caddy", filename: "Caddyfile", content: lines.join("\n") };
  }

  throw new Error(`Unsupported platform: ${platform}`);
}

/**
 * Audit a raw HTTP response header dump (e.g. from `curl -I`) for security hygiene.
 */
export function auditHeadersText(rawText = "") {
  const lines = String(rawText || "").split(/\r?\n/);
  const headers = {};
  let statusLine = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^HTTP\/[\d.]+\s+\d{3}/i.test(trimmed)) {
      statusLine = trimmed;
      continue;
    }
    const idx = trimmed.indexOf(":");
    if (idx > 0) {
      const key = trimmed.slice(0, idx).trim().toLowerCase();
      const val = trimmed.slice(idx + 1).trim();
      headers[key] = headers[key] ? `${headers[key]}, ${val}` : val;
    }
  }

  const checks = [];
  let score = 0;

  const addCheck = (name, present, pts, detail) => {
    if (present) score += pts;
    checks.push({ name, pass: present, points: present ? pts : 0, maxPoints: pts, detail });
  };

  const hsts = headers["strict-transport-security"] || "";
  const hstsMaxAge = Number((/max-age=(\d+)/i.exec(hsts) || [])[1] || 0);
  addCheck(
    "Strict-Transport-Security",
    hstsMaxAge >= 31536000,
    25,
    hsts ? `Found (${hsts})` : "Missing HSTS header (set max-age>=31536000; includeSubDomains)."
  );

  const csp = headers["content-security-policy"] || "";
  const cspSafe = Boolean(csp) && !csp.includes("'unsafe-eval'") && !/script-src[^;]*'unsafe-inline'/i.test(csp);
  addCheck(
    "Content-Security-Policy",
    cspSafe,
    25,
    csp
      ? cspSafe
        ? "Enforcing CSP present without unsafe-inline/unsafe-eval."
        : "CSP present but contains 'unsafe-inline' or 'unsafe-eval'."
      : "Missing enforcing Content-Security-Policy header."
  );

  const xcto = (headers["x-content-type-options"] || "").toLowerCase();
  addCheck(
    "X-Content-Type-Options",
    xcto === "nosniff",
    15,
    xcto === "nosniff" ? "nosniff enabled." : "Missing X-Content-Type-Options: nosniff."
  );

  const xfo = (headers["x-frame-options"] || "").toUpperCase();
  const hasFrameAncestors = /frame-ancestors\s+/i.test(csp);
  addCheck(
    "Clickjacking Protection",
    hasFrameAncestors || xfo === "DENY" || xfo === "SAMEORIGIN",
    15,
    hasFrameAncestors || xfo ? `Protected (${hasFrameAncestors ? "CSP frame-ancestors" : xfo}).` : "Add CSP frame-ancestors 'none' or X-Frame-Options: DENY."
  );

  const refPol = headers["referrer-policy"] || "";
  addCheck(
    "Referrer-Policy",
    Boolean(refPol),
    10,
    refPol ? `Set to ${refPol}.` : "Missing Referrer-Policy (recommend strict-origin-when-cross-origin)."
  );

  const permPol = headers["permissions-policy"] || "";
  addCheck(
    "Permissions-Policy",
    Boolean(permPol),
    10,
    permPol ? `Set to ${permPol}.` : "Missing Permissions-Policy (restrict camera, microphone, geolocation)."
  );

  const warnings = [];
  if (headers["x-powered-by"]) {
    warnings.push(`Information leak: remove X-Powered-By (${headers["x-powered-by"]}).`);
    score = Math.max(0, score - 5);
  }
  if (headers["server"] && /\d+\.\d+/.test(headers["server"])) {
    warnings.push(`Server version exposed (${headers["server"]}); disable server_tokens.`);
    score = Math.max(0, score - 5);
  }
  if (
    (headers["access-control-allow-origin"] || "").trim() === "*" &&
    (headers["access-control-allow-credentials"] || "").trim().toLowerCase() === "true"
  ) {
    warnings.push("Critical CORS misconfiguration: Access-Control-Allow-Origin: * cannot be paired with Access-Control-Allow-Credentials: true.");
    score = Math.max(0, score - 15);
  }

  const grade =
    score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";

  return {
    statusLine,
    headerCount: Object.keys(headers).length,
    score,
    grade,
    checks,
    warnings,
  };
}

/**
 * Quick interactive status code diagnoser for status guide pages.
 */
export function diagnoseStatusCode(code, stack = "nginx") {
  const num = Number(code);
  const entry = STATUS_CATALOG.find((item) => item.code === num);
  if (!entry) {
    return null;
  }
  const s = String(stack || "nginx").toLowerCase();
  const stackHints = {
    nginx: {
      502: "Check upstream socket/port in `proxy_pass`, verify app service is running, and increase `proxy_buffer_size 16k;`.",
      504: "Raise `proxy_read_timeout 120s;` and `proxy_send_timeout 120s;`, and move heavy jobs to an async queue.",
      413: "Set `client_max_body_size 50M;` inside the `http`, `server`, or `location` block and reload Nginx.",
      404: "For SPAs add `try_files $uri $uri/ /index.html;` inside `location /`.",
      431: "Increase `large_client_header_buffers 4 32k;` and prune oversized auth cookies.",
    },
    cloudflare: {
      520: "Origin reset TCP or returned >16KB headers; check origin crash logs and reduce Set-Cookie header bloat.",
      521: "Allowlist Cloudflare IPv4/IPv6 ranges in firewall/ufw/iptables and verify origin listens on port 443.",
      522: "Eliminate SYN packet drops, verify AWS Security Group / firewall rules, and enable TCP keep-alive.",
      524: "Cloudflare enforces a 100s origin response timeout on Free/Pro/Business; stream early bytes or offload to async polling.",
      429: "Check Cloudflare WAF Rate Limiting rules and emit standard `Retry-After` headers.",
    },
    node: {
      431: "Pass `--max-http-header-size=32768` to Node.js and shrink oversized JWTs or cookies.",
      413: "Raise `express.json({ limit: '10mb' })` or Fastify `bodyLimit` to match reverse proxy limits.",
      401: "Verify `Authorization: Bearer <token>` parsing, clock skew (`clockTolerance`), and CORS `credentials: 'include'`.",
      500: "Inspect unhandled promise rejections, missing env vars, and return RFC 9457 JSON without leaking stack traces.",
    },
  };

  const hint =
    (stackHints[s] && stackHints[s][num]) ||
    `Inspect ${s.toUpperCase()} access/error logs and run \`curl -i -sS https://your-domain.example/path\` to inspect exact response headers for HTTP ${num}.`;

  return {
    ...entry,
    stack: s,
    stackHint: hint,
    curlCheck: `curl -i -sS --max-time 15 https://your-domain.example/endpoint`,
  };
}
