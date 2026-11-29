/**
 * US 50-State Economic Nexus & SaaS Sales Tax Hub — Client-Side Interactive UI (Zero-CDN)
 */
import {
  US_STATES,
  evaluateStateNexus,
  evaluateMultiStatePortfolio,
  formatPortfolioCsv,
  formatNexusMarkdown,
  PRESET_PORTFOLIOS,
} from "./engine.mjs";

function fmtMoney(val) {
  return "$" + Number(val || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function showToast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function statusBadge(status) {
  const map = {
    TRIGGERED: { cls: "badge-critical", text: "NEXUS TRIGGERED" },
    APPROACHING: { cls: "badge-high", text: "APPROACHING (≥75%)" },
    SAFE: { cls: "badge-valid", text: "BELOW THRESHOLD" },
    NO_SALES_TAX: { cls: "badge-medium", text: "NO STATE SALES TAX" },
  };
  const item = map[status] || { cls: "badge-medium", text: status };
  return `<span class="badge ${item.cls}">${item.text}</span>`;
}

// ---------------------------------------------------------------------------
// 1. Homepage 50-State Filter & Quick Estimator
// ---------------------------------------------------------------------------
function initHomeDirectory() {
  const searchInput = document.getElementById("state-search");
  const filterButtons = document.querySelectorAll(".cat-btn[data-filter]");
  const cards = document.querySelectorAll(".state-card");
  const countEl = document.getElementById("state-visible-count");
  if (!searchInput || !cards.length) return;

  let activeFilter = "all";

  function applyFilters() {
    const q = searchInput.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const hay = (card.dataset.search || "").toLowerCase();
      const saas = card.dataset.saas || "";
      const hasTax = card.dataset.hastax === "true";
      const region = card.dataset.region || "";

      let matchFilter = true;
      if (activeFilter === "saas-taxable") matchFilter = saas === "taxable" || saas === "partial";
      else if (activeFilter === "saas-exempt") matchFilter = saas === "exempt";
      else if (activeFilter === "no-sales-tax") matchFilter = !hasTax;
      else if (["West", "Midwest", "South", "Northeast"].includes(activeFilter)) matchFilter = region === activeFilter;

      const matchQuery = !q || hay.includes(q);
      const show = matchFilter && matchQuery;
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });
    if (countEl) countEl.textContent = `Showing ${visible} of 50 US states`;
  }

  searchInput.addEventListener("input", applyFilters);
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter || "all";
      applyFilters();
    });
  });
}

// ---------------------------------------------------------------------------
// 2. Single-State Interactive Nexus Calculator (on all 50 State Pages)
// ---------------------------------------------------------------------------
function initSingleStateCalculator() {
  const root = document.getElementById("state-calc-root");
  if (!root) return;

  const stateCode = root.dataset.stateCode;
  const salesEl = document.getElementById("sc-sales");
  const txEl = document.getElementById("sc-tx");
  const prodEl = document.getElementById("sc-product");
  const custEl = document.getElementById("sc-customer");
  const kpiEl = document.getElementById("sc-kpis");
  const progressWrap = document.getElementById("sc-progress");
  const actionEl = document.getElementById("sc-action");
  const copyBtn = document.getElementById("btn-copy-md");
  const exportBtn = document.getElementById("btn-export-json");

  let lastResult = null;

  function render() {
    lastResult = evaluateStateNexus({
      stateCode,
      annualSales: Number(salesEl.value || 0),
      transactionCount: Number(txEl.value || 0),
      productType: prodEl.value,
      customerType: custEl.value,
    });

    const pctCap = Math.min(100, lastResult.maxProgressPct);
    const barColor =
      lastResult.nexusStatus === "TRIGGERED"
        ? "var(--red)"
        : lastResult.nexusStatus === "APPROACHING"
          ? "var(--amber)"
          : "var(--green)";

    kpiEl.innerHTML = `
      <div class="kpi">
        <div class="kpi-label">Nexus Status</div>
        <div class="kpi-value" style="font-size:1.05rem;margin-top:8px;">${statusBadge(lastResult.nexusStatus)}</div>
        <div class="kpi-sub">${lastResult.thresholdRule}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Threshold Progress</div>
        <div class="kpi-value">${lastResult.maxProgressPct.toFixed(1)}%</div>
        <div class="kpi-sub">${lastResult.remainingSalesBuffer !== null ? fmtMoney(lastResult.remainingSalesBuffer) + " sales buffer left" : "No state threshold"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Product Taxability</div>
        <div class="kpi-value" style="font-size:1.05rem;margin-top:6px;">${lastResult.taxability.label}</div>
        <div class="kpi-sub">Effective rate: ${lastResult.taxability.effectiveRate.toFixed(2)}%</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Est. Annual Tax Exposure</div>
        <div class="kpi-value">${fmtMoney(lastResult.estimatedAnnualTaxExposure)}</div>
        <div class="kpi-sub">${lastResult.nexusTriggered && lastResult.taxability.taxable ? "Collection required if unregistered" : "No current state liability"}</div>
      </div>
    `;

    progressWrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:0.84rem;color:var(--muted);margin-bottom:6px;">
        <span>Threshold Utilization (${lastResult.stateName})</span>
        <strong>${lastResult.maxProgressPct.toFixed(1)}%</strong>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${pctCap}%;background:${barColor};"></div></div>
    `;

    actionEl.innerHTML = `<strong>Compliance Recommendation:</strong> ${lastResult.actionSummary}`;
  }

  [salesEl, txEl, prodEl, custEl].forEach((el) => el && el.addEventListener("input", render));
  [prodEl, custEl].forEach((el) => el && el.addEventListener("change", render));

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (!lastResult) return;
      try {
        await navigator.clipboard.writeText(formatNexusMarkdown(lastResult));
        showToast("Copied Markdown summary!");
      } catch {
        showToast("Clipboard unavailable — use Export JSON.");
      }
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      if (!lastResult) return;
      downloadFile(
        `${lastResult.stateCode.toLowerCase()}-sales-tax-nexus.json`,
        JSON.stringify(lastResult, null, 2),
        "application/json"
      );
      showToast("Exported JSON report!");
    });
  }

  render();
}

// ---------------------------------------------------------------------------
// 3. Multi-State Portfolio Calculator (on multi-state-nexus-calculator.html)
// ---------------------------------------------------------------------------
function initMultiStateCalculator() {
  const root = document.getElementById("multi-calc-root");
  if (!root) return;

  const prodEl = document.getElementById("mc-product");
  const custEl = document.getElementById("mc-customer");
  const rowsBody = document.getElementById("mc-rows");
  const addStateSel = document.getElementById("mc-add-state");
  const addBtn = document.getElementById("mc-add-btn");
  const kpiEl = document.getElementById("mc-kpis");
  const resultsBody = document.getElementById("mc-results-body");
  const copyBtn = document.getElementById("mc-copy-md");
  const csvBtn = document.getElementById("mc-export-csv");
  const jsonBtn = document.getElementById("mc-export-json");

  // Populate state selector
  if (addStateSel) {
    addStateSel.innerHTML = US_STATES.map(
      (s) => `<option value="${s.code}">${s.name} (${s.code})</option>`
    ).join("");
  }

  let entries = PRESET_PORTFOLIOS.bootstrapped_saas.entries.map((e) => ({ ...e }));
  let lastPortfolio = null;

  function renderInputRows() {
    rowsBody.innerHTML = entries
      .map((entry, idx) => {
        const st = US_STATES.find((s) => s.code === entry.stateCode);
        return `
        <tr>
          <td><strong>${st ? st.name : entry.stateCode}</strong> (${entry.stateCode})</td>
          <td><input class="inline-num" type="number" min="0" step="1000" data-idx="${idx}" data-field="annualSales" value="${entry.annualSales}"></td>
          <td><input class="inline-num" type="number" min="0" step="10" data-idx="${idx}" data-field="transactionCount" value="${entry.transactionCount}"></td>
          <td><button type="button" class="btn btn-sm" data-remove="${idx}">Remove</button></td>
        </tr>`;
      })
      .join("");

    rowsBody.querySelectorAll("input.inline-num").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        entries[idx][field] = Number(e.target.value || 0);
        renderResults();
      });
    });

    rowsBody.querySelectorAll("button[data-remove]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const idx = Number(e.target.dataset.remove);
        entries.splice(idx, 1);
        renderInputRows();
        renderResults();
      });
    });
  }

  function renderResults() {
    lastPortfolio = evaluateMultiStatePortfolio(entries, {
      productType: prodEl.value,
      customerType: custEl.value,
    });

    kpiEl.innerHTML = `
      <div class="kpi">
        <div class="kpi-label">States Triggered</div>
        <div class="kpi-value" style="color:${lastPortfolio.triggeredCount > 0 ? "var(--red)" : "var(--green)"}">${lastPortfolio.triggeredCount} / ${lastPortfolio.evaluatedCount}</div>
        <div class="kpi-sub">${lastPortfolio.taxableTriggeredCount} with taxable liability</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Approaching (≥75%)</div>
        <div class="kpi-value" style="color:var(--amber)">${lastPortfolio.approachingCount}</div>
        <div class="kpi-sub">Watch closely this quarter</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Evaluated Sales</div>
        <div class="kpi-value">${fmtMoney(lastPortfolio.totalAnnualSales)}</div>
        <div class="kpi-sub">${lastPortfolio.totalTransactions.toLocaleString("en-US")} transactions</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Est. Annual Tax Exposure</div>
        <div class="kpi-value">${fmtMoney(lastPortfolio.totalEstimatedTaxExposure)}</div>
        <div class="kpi-sub">Across triggered taxable states</div>
      </div>
    `;

    resultsBody.innerHTML = lastPortfolio.results
      .map(
        (r) => `
      <tr class="${r.nexusStatus === "TRIGGERED" ? "highlight-row" : ""}">
        <td><a href="./${r.slug}"><strong>${r.stateName}</strong> (${r.stateCode})</a></td>
        <td>${fmtMoney(r.annualSales)}</td>
        <td>${r.transactionCount.toLocaleString("en-US")}</td>
        <td>${r.thresholdRule}</td>
        <td>${r.maxProgressPct.toFixed(1)}%</td>
        <td>${statusBadge(r.nexusStatus)}</td>
        <td>${r.taxability.label}</td>
        <td><strong>${fmtMoney(r.estimatedAnnualTaxExposure)}</strong></td>
      </tr>`
      )
      .join("");
  }

  // Preset buttons
  document.querySelectorAll("button[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.preset;
      const preset = PRESET_PORTFOLIOS[key];
      if (!preset) return;
      prodEl.value = preset.productType;
      custEl.value = preset.customerType;
      entries = preset.entries.map((e) => ({ ...e }));
      renderInputRows();
      renderResults();
      showToast(`Loaded preset: ${preset.label}`);
    });
  });

  if (addBtn && addStateSel) {
    addBtn.addEventListener("click", () => {
      const code = addStateSel.value;
      if (entries.some((e) => e.stateCode === code)) {
        showToast(`${code} is already in your portfolio.`);
        return;
      }
      entries.push({ stateCode: code, annualSales: 50000, transactionCount: 75 });
      renderInputRows();
      renderResults();
    });
  }

  [prodEl, custEl].forEach((el) => el && el.addEventListener("change", renderResults));

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (!lastPortfolio) return;
      try {
        await navigator.clipboard.writeText(formatNexusMarkdown(lastPortfolio));
        showToast("Copied Markdown report!");
      } catch {
        showToast("Clipboard unavailable — use Export CSV.");
      }
    });
  }

  if (csvBtn) {
    csvBtn.addEventListener("click", () => {
      if (!lastPortfolio) return;
      downloadFile("us-sales-tax-nexus-portfolio.csv", formatPortfolioCsv(lastPortfolio), "text/csv;charset=utf-8");
      showToast("Exported CSV report!");
    });
  }

  if (jsonBtn) {
    jsonBtn.addEventListener("click", () => {
      if (!lastPortfolio) return;
      downloadFile(
        "us-sales-tax-nexus-portfolio.json",
        JSON.stringify(lastPortfolio, null, 2),
        "application/json"
      );
      showToast("Exported JSON report!");
    });
  }

  renderInputRows();
  renderResults();
}

document.addEventListener("DOMContentLoaded", () => {
  initHomeDirectory();
  initSingleStateCalculator();
  initMultiStateCalculator();
});
