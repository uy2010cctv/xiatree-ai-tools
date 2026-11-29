// EU VAT & Reverse-Charge Invoice Kit — Client-Side Interactive UI (Zero-CDN ESM)
import {
  EU_COUNTRIES,
  calculateEuVatInvoice,
  calculateOssThresholdStatus,
  filterCountries,
  getCountryByCode,
  validateVatFormat,
} from "./engine.mjs";

function showToast(msg) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function copyText(text, label = "Copied to clipboard") {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => showToast("Copy failed"));
  } else {
    showToast(label);
  }
}

function fmtEur(num) {
  return `€${Number(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 1. Homepage 27-Country Search & Filter
function initDirectoryFilter() {
  const grid = document.getElementById("country-grid");
  const searchInput = document.getElementById("country-search");
  const filterBtns = document.querySelectorAll("[data-filter]");
  const countLine = document.getElementById("country-count-line");
  if (!grid || !searchInput) return;

  let activeFilter = "all";
  const cards = Array.from(grid.querySelectorAll("[data-country-code]"));

  function applyFilter() {
    const allowed = new Set(
      filterCountries(searchInput.value, activeFilter).map((c) => c.code)
    );
    let visible = 0;
    cards.forEach((card) => {
      const show = allowed.has(card.dataset.countryCode);
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });
    if (countLine) {
      countLine.textContent = `Showing ${visible} of ${EU_COUNTRIES.length} EU Member States`;
    }
  }

  searchInput.addEventListener("input", applyFilter);
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter || "all";
      applyFilter();
    });
  });
}

// 2. Full Interactive EU VAT / VIES Format & Reverse-Charge Calculator
function initFullCalculator() {
  const root = document.getElementById("eu-vat-calc-app");
  if (!root) return;

  const sellerEl = document.getElementById("calc-seller");
  const buyerEl = document.getElementById("calc-buyer");
  const buyerTypeEl = document.getElementById("calc-buyer-type");
  const supplyTypeEl = document.getElementById("calc-supply-type");
  const vatInputEl = document.getElementById("calc-buyer-vat");
  const netEl = document.getElementById("calc-net");
  const sampleBtn = document.getElementById("calc-fill-sample");
  const copyClauseBtn = document.getElementById("calc-copy-clause");
  const outEl = document.getElementById("calc-output");

  let lastClauseText = "";

  function render() {
    const res = calculateEuVatInvoice({
      sellerLocation: sellerEl.value,
      buyerCountryCode: buyerEl.value,
      buyerType: buyerTypeEl.value,
      buyerVatNumber: vatInputEl.value,
      netAmount: Number(netEl.value || 0),
      supplyType: supplyTypeEl.value,
    });

    const vatStatusHtml = res.viesValidation
      ? res.viesValidation.valid
        ? `<span class="badge badge-valid">VIES Format Valid: ${escapeHtml(res.viesValidation.normalized)}</span>`
        : `<span class="badge badge-critical">VIES Format Invalid</span> <span style="color:var(--muted);font-size:0.84rem;">${escapeHtml(res.viesValidation.errors.join(" "))}</span>`
      : `<span class="badge badge-medium">No VAT ID Entered</span>`;

    const clauseLines = [res.invoiceLegend.english];
    if (res.invoiceLegend.local) clauseLines.push(res.invoiceLegend.local);
    lastClauseText = clauseLines.join("\n");

    const warningsHtml = res.warnings
      .map(
        (w) =>
          `<div class="callout ${res.reverseChargeApplies ? "callout-good" : "callout-warn"}">${escapeHtml(w)}</div>`
      )
      .join("");

    const checklistHtml = res.mandatoryInvoiceFields
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    outEl.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label">Tax Regime</div>
          <div class="kpi-value" style="font-size:1.02rem;line-height:1.3;">
            <span class="badge badge-${res.regimeBadge}">${escapeHtml(res.regime)}</span>
          </div>
          <div class="kpi-sub">${escapeHtml(res.sellerName)} → ${escapeHtml(res.buyerCountry.name)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Applied VAT Rate</div>
          <div class="kpi-value">${res.vatRatePct}%</div>
          <div class="kpi-sub">${res.reverseChargeApplies ? "0% Reverse Charge" : escapeHtml(res.buyerCountry.localVatName)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">VAT Amount</div>
          <div class="kpi-value">${fmtEur(res.vatAmount)}</div>
          <div class="kpi-sub">Net: ${fmtEur(res.netAmount)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Gross Invoice Total</div>
          <div class="kpi-value">${fmtEur(res.grossAmount)}</div>
          <div class="kpi-sub">Currency ref: ${escapeHtml(res.buyerCountry.currency)}</div>
        </div>
      </div>

      <div style="margin:12px 0;">${vatStatusHtml}</div>

      <h3 style="margin:16px 0 6px;font-size:1rem;">Statutory Invoice Wording (${escapeHtml(res.invoiceLegend.directiveRef)})</h3>
      <div class="clause-box">${escapeHtml(lastClauseText)}</div>

      ${warningsHtml}

      <h3 style="margin:18px 0 6px;font-size:1rem;">Mandatory EU Directive 2006/112/EC Invoice Checklist</h3>
      <ul class="checklist">${checklistHtml}</ul>
    `;
  }

  [sellerEl, buyerEl, buyerTypeEl, supplyTypeEl, vatInputEl, netEl].forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  if (sampleBtn) {
    sampleBtn.addEventListener("click", () => {
      const c = getCountryByCode(buyerEl.value);
      if (c) {
        vatInputEl.value = c.sampleVat;
        buyerTypeEl.value = "b2b";
        render();
        showToast(`Loaded sample ${c.name} VAT ID (${c.sampleVat})`);
      }
    });
  }

  if (copyClauseBtn) {
    copyClauseBtn.addEventListener("click", () => {
      copyText(lastClauseText, "Copied invoice VAT wording!");
    });
  }

  render();

  // OSS Threshold Mini-Calculator
  const ossSalesEl = document.getElementById("oss-sales");
  const ossSellerEl = document.getElementById("oss-seller-type");
  const ossOutEl = document.getElementById("oss-output");
  if (ossSalesEl && ossSellerEl && ossOutEl) {
    function renderOss() {
      const isEu = ossSellerEl.value === "eu";
      const status = calculateOssThresholdStatus(Number(ossSalesEl.value || 0), isEu);
      const fillPct = Math.min(100, status.pctOfThreshold);
      const barColor =
        status.badge === "critical"
          ? "var(--red)"
          : status.badge === "high"
          ? "var(--amber)"
          : "var(--green)";
      ossOutEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span class="badge badge-${status.badge}">${escapeHtml(status.status)}</span>
          <span style="font-family:var(--font-mono);font-size:0.86rem;color:var(--muted);">
            ${fmtEur(status.salesEur)} / ${fmtEur(status.thresholdEur)} threshold
          </span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${fillPct}%;background:${barColor};"></div></div>
        <p style="margin:6px 0 0;color:var(--muted);font-size:0.88rem;">${escapeHtml(status.guidance)}</p>
      `;
    }
    ossSalesEl.addEventListener("input", renderOss);
    ossSellerEl.addEventListener("change", renderOss);
    renderOss();
  }
}

// 3. Per-Country Interactive VIES Validator & Net/Gross Calculator
function initCountryWidget() {
  const widget = document.getElementById("country-vat-widget");
  if (!widget) return;

  const code = widget.dataset.countryCode;
  const country = getCountryByCode(code);
  if (!country) return;

  const vatInput = document.getElementById("cw-vat");
  const netInput = document.getElementById("cw-net");
  const sellerSel = document.getElementById("cw-seller");
  const typeSel = document.getElementById("cw-type");
  const sampleBtn = document.getElementById("cw-sample");
  const copyBtn = document.getElementById("cw-copy");
  const outEl = document.getElementById("cw-output");

  let currentClause = country.localReverseChargeClause;

  function render() {
    const res = calculateEuVatInvoice({
      sellerLocation: sellerSel.value,
      buyerCountryCode: country.code,
      buyerType: typeSel.value,
      buyerVatNumber: vatInput.value,
      netAmount: Number(netInput.value || 0),
      supplyType: "saas_digital",
    });

    const v = vatInput.value ? validateVatFormat(vatInput.value, country.code) : null;
    const vBadge = !v
      ? `<span class="badge badge-medium">Enter ${country.vatPrefix} VAT ID to test</span>`
      : v.valid
      ? `<span class="badge badge-valid">Valid ${country.name} Format (${escapeHtml(v.normalized)})</span>`
      : `<span class="badge badge-critical">Invalid Format</span> <span style="font-size:0.84rem;color:var(--muted);">${escapeHtml(v.errors.join(" "))}</span>`;

    currentClause = [res.invoiceLegend.english, res.invoiceLegend.local]
      .filter(Boolean)
      .join("\n");

    outEl.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label">Applied Rate</div>
          <div class="kpi-value">${res.vatRatePct}%</div>
          <div class="kpi-sub"><span class="badge badge-${res.regimeBadge}">${escapeHtml(res.regime)}</span></div>
        </div>
        <div class="kpi">
          <div class="kpi-label">VAT Amount</div>
          <div class="kpi-value">${fmtEur(res.vatAmount)}</div>
          <div class="kpi-sub">Net: ${fmtEur(res.netAmount)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Gross Total</div>
          <div class="kpi-value">${fmtEur(res.grossAmount)}</div>
          <div class="kpi-sub">Standard rate: ${country.standardRate}%</div>
        </div>
      </div>
      <div style="margin:10px 0;">${vBadge}</div>
      <div class="clause-box">${escapeHtml(currentClause)}</div>
    `;
  }

  [vatInput, netInput, sellerSel, typeSel].forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  if (sampleBtn) {
    sampleBtn.addEventListener("click", () => {
      vatInput.value = country.sampleVat;
      typeSel.value = "b2b";
      render();
      showToast(`Filled sample ${country.name} VAT ID`);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      copyText(currentClause, `Copied ${country.name} VAT clause!`);
    });
  }

  render();
}

// 4. Generic Copy Buttons on static pages
function initStaticCopyButtons() {
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(btn.dataset.copyText || "", "Copied clause to clipboard!");
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initDirectoryFilter();
  initFullCalculator();
  initCountryWidget();
  initStaticCopyButtons();
});
