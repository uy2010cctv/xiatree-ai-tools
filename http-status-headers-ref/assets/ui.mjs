/**
 * HTTP Status & Security Headers Fix Hub — Browser UI Controller
 * Zero external dependencies; binds all interactive generators, auditors, and search filters.
 */
import {
  searchStatusCodes,
  buildCspHeader,
  buildHstsHeader,
  buildCorsHeaders,
  buildServerConfig,
  auditHeadersText,
  diagnoseStatusCode,
} from "./engine.mjs";

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wireCopyButton(btnId, getText) {
  const btn = $(btnId);
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const text = getText();
    try {
      await navigator.clipboard.writeText(text);
      const old = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => {
        btn.textContent = old;
      }, 1500);
    } catch {
      btn.textContent = "Select & Copy Above";
    }
  });
}

function initHomeDirectory() {
  const searchInput = $("status-search");
  const grid = $("status-grid");
  const buttons = document.querySelectorAll("[data-filter-class]");
  if (!searchInput || !grid) return;

  let activeClass = "all";

  const render = () => {
    const matches = searchStatusCodes(searchInput.value, activeClass);
    if (matches.length === 0) {
      grid.innerHTML = `<div class="panel">No HTTP status codes matched your filter. Try searching <code>502</code>, <code>429</code>, or <code>Cloudflare</code>.</div>`;
      return;
    }
    grid.innerHTML = matches
      .map(
        (m) => `
      <a class="card" href="${m.slug}">
        <div class="card-top">
          <span class="code-badge code-${m.cls}">${m.code}</span>
          <span class="pill pill-${m.cls}">${escapeHtml(m.rfc)}</span>
        </div>
        <h3>${m.code} ${escapeHtml(m.name)}</h3>
        <p>${escapeHtml(m.summary)}</p>
      </a>`
      )
      .join("");
  };

  searchInput.addEventListener("input", render);
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeClass = btn.getAttribute("data-filter-class") || "all";
      render();
    });
  });

  // Quick Response Header Auditor on homepage
  const auditInput = $("audit-input");
  const auditOut = $("audit-output");
  if (auditInput && auditOut) {
    const runAudit = () => {
      const res = auditHeadersText(auditInput.value);
      const warnHtml = res.warnings
        .map((w) => `<div class="alert alert-err">${escapeHtml(w)}</div>`)
        .join("");
      const rows = res.checks
        .map(
          (c) =>
            `<tr><td>${escapeHtml(c.name)}</td><td>${c.pass ? "✅ PASS" : "❌ FIX"}</td><td>${escapeHtml(c.detail)}</td></tr>`
        )
        .join("");
      auditOut.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi"><div class="label">Security Grade</div><div class="val">${escapeHtml(res.grade)}</div></div>
          <div class="kpi"><div class="label">Score</div><div class="val">${res.score}/100</div></div>
          <div class="kpi"><div class="label">Parsed Headers</div><div class="val">${res.headerCount}</div></div>
        </div>
        ${warnHtml}
        <div class="table-wrap"><table><thead><tr><th>Header Check</th><th>Status</th><th>Recommendation</th></tr></thead><tbody>${rows}</tbody></table></div>
      `;
    };
    auditInput.addEventListener("input", runAudit);
    runAudit();
  }
}

function initCspGenerator() {
  if (!$("csp-output")) return;
  const update = () => {
    const res = buildCspHeader({
      defaultSrc: $("csp-default").value,
      scriptSrc: $("csp-script").value,
      styleSrc: $("csp-style").value,
      imgSrc: $("csp-img").value,
      connectSrc: $("csp-connect").value,
      fontSrc: $("csp-font").value,
      frameAncestors: $("csp-frame").value,
      objectSrc: $("csp-object").value,
      baseUri: $("csp-base").value,
      formAction: $("csp-form").value,
      nonceToken: $("csp-nonce").value,
      reportTo: $("csp-report-to").value,
      useStrictDynamic: $("csp-strict-dynamic").checked,
      upgradeInsecureRequests: $("csp-upgrade").checked,
      reportOnly: $("csp-report-only").checked,
    });
    const fullHeader = `${res.headerName}: ${res.headerValue}`;
    $("csp-output").textContent = fullHeader;
    $("csp-kpis").innerHTML = `
      <div class="kpi"><div class="label">CSP Grade</div><div class="val">${escapeHtml(res.grade)}</div></div>
      <div class="kpi"><div class="label">Score</div><div class="val">${res.score}/100</div></div>
      <div class="kpi"><div class="label">Directives</div><div class="val">${res.directives.length}</div></div>
    `;
    $("csp-warnings").innerHTML =
      res.warnings.length === 0
        ? `<div class="alert alert-ok">Strong CSP configuration: zero unsafe directives detected.</div>`
        : res.warnings.map((w) => `<div class="alert alert-warn">${escapeHtml(w)}</div>`).join("");
  };

  document.querySelectorAll("#tool-inputs input").forEach((el) => {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  wireCopyButton("btn-copy-csp", () => $("csp-output").textContent);
  update();
}

function initHstsGenerator() {
  if (!$("hsts-output")) return;
  const update = () => {
    const res = buildHstsHeader({
      maxAge: Number($("hsts-max-age").value),
      includeSubDomains: $("hsts-subdomains").checked,
      preload: $("hsts-preload").checked,
    });
    const fullHeader = `${res.headerName}: ${res.headerValue}`;
    $("hsts-output").textContent = fullHeader;
    $("hsts-kpis").innerHTML = `
      <div class="kpi"><div class="label">Duration</div><div class="val">${res.days} days</div></div>
      <div class="kpi"><div class="label">Preload Eligible</div><div class="val">${res.preloadEligible ? "YES" : "NO"}</div></div>
      <div class="kpi"><div class="label">Max-Age (sec)</div><div class="val">${res.maxAge}</div></div>
    `;
    $("hsts-warnings").innerHTML =
      res.issues.length === 0
        ? `<div class="alert alert-ok">Ready for production HTTPS and hstspreload.org submission.</div>`
        : res.issues.map((w) => `<div class="alert alert-warn">${escapeHtml(w)}</div>`).join("");
  };

  document.querySelectorAll("#tool-inputs input, #tool-inputs select").forEach((el) => {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  const preset = $("hsts-preset");
  if (preset) {
    preset.addEventListener("change", () => {
      if (preset.value) $("hsts-max-age").value = preset.value;
      update();
    });
  }
  wireCopyButton("btn-copy-hsts", () => $("hsts-output").textContent);
  update();
}

function initCorsGenerator() {
  if (!$("cors-output")) return;
  const update = () => {
    const res = buildCorsHeaders({
      origin: $("cors-origin").value,
      methods: $("cors-methods").value,
      allowHeaders: $("cors-allow-headers").value,
      exposeHeaders: $("cors-expose-headers").value,
      credentials: $("cors-credentials").checked,
      maxAge: Number($("cors-max-age").value),
    });
    const headerLines = Object.entries(res.headers)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
    $("cors-output").textContent = headerLines;
    $("cors-kpis").innerHTML = `
      <div class="kpi"><div class="label">Browser Spec Status</div><div class="val">${res.valid ? "VALID" : "INVALID"}</div></div>
      <div class="kpi"><div class="label">Headers Emitted</div><div class="val">${Object.keys(res.headers).length}</div></div>
      <div class="kpi"><div class="label">Credentials</div><div class="val">${$("cors-credentials").checked ? "ON" : "OFF"}</div></div>
    `;
    const alerts = [
      ...res.errors.map((e) => `<div class="alert alert-err">${escapeHtml(e)}</div>`),
      ...res.warnings.map((w) => `<div class="alert alert-warn">${escapeHtml(w)}</div>`),
    ];
    $("cors-warnings").innerHTML =
      alerts.length === 0
        ? `<div class="alert alert-ok">Valid CORS response headers. Remember to return HTTP 204 for OPTIONS preflight requests.</div>`
        : alerts.join("");
  };

  document.querySelectorAll("#tool-inputs input").forEach((el) => {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  wireCopyButton("btn-copy-cors", () => $("cors-output").textContent);
  update();
}

function initConfigBuilder() {
  if (!$("cfg-output")) return;
  const update = () => {
    const res = buildServerConfig({
      platform: $("cfg-platform").value,
      csp: $("cfg-csp").value,
      hsts: $("cfg-hsts").value,
      referrerPolicy: $("cfg-referrer").value,
      permissionsPolicy: $("cfg-permissions").value,
      frameOptions: $("cfg-frame").value,
      corsOrigin: $("cfg-cors-origin").value,
      corsCredentials: $("cfg-cors-creds").checked,
      clientMaxBodySize: $("cfg-max-body").value,
      proxyReadTimeout: Number($("cfg-timeout").value),
      spaFallback: $("cfg-spa").checked,
    });
    $("cfg-filename").textContent = res.filename;
    $("cfg-output").textContent = res.content;
  };

  document.querySelectorAll("#tool-inputs input, #tool-inputs select").forEach((el) => {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  wireCopyButton("btn-copy-cfg", () => $("cfg-output").textContent);
  update();
}

function initStatusDiagnoser() {
  const stackSel = $("diag-stack");
  const out = $("diag-output");
  if (!stackSel || !out) return;
  const code = Number(stackSel.getAttribute("data-status-code"));
  const update = () => {
    const res = diagnoseStatusCode(code, stackSel.value);
    if (!res) return;
    out.innerHTML = `
      <div class="alert alert-ok"><strong>${escapeHtml(res.stack.toUpperCase())} Remediation:</strong> ${escapeHtml(res.stackHint)}</div>
      <pre class="code-block"><code>${escapeHtml(res.curlCheck)}</code></pre>
    `;
  };
  stackSel.addEventListener("change", update);
  update();
}

document.addEventListener("DOMContentLoaded", () => {
  initHomeDirectory();
  initCspGenerator();
  initHstsGenerator();
  initCorsGenerator();
  initConfigBuilder();
  initStatusDiagnoser();
});
