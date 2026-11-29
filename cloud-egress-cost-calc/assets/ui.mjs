/**
 * Cloud Egress Cost Calc — Browser UI Controller (Pure ESM, Zero Dependencies)
 */
import {
  compareAllProviders,
  computeR2VsB2EgressBreakeven,
  formatUsd,
  formatMarkdownReport,
  formatCsvReport,
} from "./engine.mjs";

const PRESETS = {
  "saas-media": {
    label: "SaaS User Uploads (2 TB / 15 TB egress)",
    storageGb: 2000,
    egressGb: 15000,
    classAMillions: 2,
    classBMillions: 35,
    cdnCacheHitPct: 40,
    monthlyGrowthPct: 8,
  },
  "video-vod": {
    label: "Video / HLS Streaming (10 TB / 120 TB egress)",
    storageGb: 10000,
    egressGb: 120000,
    classAMillions: 1,
    classBMillions: 80,
    cdnCacheHitPct: 20,
    monthlyGrowthPct: 10,
  },
  "ai-datasets": {
    label: "AI / ML Checkpoints (25 TB / 60 TB egress)",
    storageGb: 25000,
    egressGb: 60000,
    classAMillions: 0.5,
    classBMillions: 15,
    cdnCacheHitPct: 0,
    monthlyGrowthPct: 12,
  },
  "static-cdn": {
    label: "Static Site & Image CDN (500 GB / 25 TB egress)",
    storageGb: 500,
    egressGb: 25000,
    classAMillions: 1,
    classBMillions: 120,
    cdnCacheHitPct: 75,
    monthlyGrowthPct: 5,
  },
  "db-backups": {
    label: "DB Backups & DR (50 TB / 5 TB egress)",
    storageGb: 50000,
    egressGb: 5000,
    classAMillions: 0.4,
    classBMillions: 2,
    cdnCacheHitPct: 0,
    monthlyGrowthPct: 6,
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadText(filename, text, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function initCalculator(root) {
  const storageEl = root.querySelector("#calc-storage");
  const egressEl = root.querySelector("#calc-egress");
  const classAEl = root.querySelector("#calc-class-a");
  const classBEl = root.querySelector("#calc-class-b");
  const cacheEl = root.querySelector("#calc-cache");
  const growthEl = root.querySelector("#calc-growth");
  const b2AllianceEl = root.querySelector("#calc-b2-alliance");
  const bunnyVolEl = root.querySelector("#calc-bunny-vol");

  const kpiWrap = root.querySelector("#calc-kpis");
  const barWrap = root.querySelector("#calc-bars");
  const tbody = root.querySelector("#calc-table-body");
  const projBody = root.querySelector("#calc-projection-body");
  const breakevenNote = root.querySelector("#calc-breakeven-note");
  const statusEl = root.querySelector("#calc-status");

  const focusProviders = (root.dataset.focusProviders || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  let lastComparison = null;

  function readWorkload() {
    return {
      storageGb: Number(storageEl?.value ?? 2000),
      egressGb: Number(egressEl?.value ?? 15000),
      classAMillions: Number(classAEl?.value ?? 2),
      classBMillions: Number(classBEl?.value ?? 35),
      cdnCacheHitPct: Number(cacheEl?.value ?? 0),
      monthlyGrowthPct: Number(growthEl?.value ?? 0),
      b2BandwidthAlliance: Boolean(b2AllianceEl?.checked),
      bunnyVolumeTier: Boolean(bunnyVolEl?.checked),
    };
  }

  function render() {
    const workload = readWorkload();
    const cmp = compareAllProviders(workload);
    lastComparison = cmp;

    if (kpiWrap) {
      const winner = cmp.cheapest;
      const aws = cmp.awsBaseline;
      kpiWrap.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">Cheapest Provider</div>
          <div class="kpi-value green">${escapeHtml(winner.shortName)}</div>
          <div class="kpi-sub">${formatUsd(winner.monthlyTotal)}/mo (${formatUsd(winner.annualTotal)}/yr)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">AWS S3 Baseline</div>
          <div class="kpi-value">${formatUsd(aws.monthlyTotal)}/mo</div>
          <div class="kpi-sub">${aws.egressSharePct}% of S3 bill is egress</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Monthly Savings vs S3</div>
          <div class="kpi-value accent">${formatUsd(cmp.maxSavingsVsAwsMonthly)}</div>
          <div class="kpi-sub">${cmp.maxSavingsVsAwsPct}% reduction with ${escapeHtml(winner.shortName)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Annual Savings vs S3</div>
          <div class="kpi-value green">${formatUsd(cmp.maxSavingsVsAwsAnnual)}</div>
          <div class="kpi-sub">12-mo growth total: ${formatUsd(cmp.projection12m[11].cumulativeSavings)}</div>
        </div>
      `;
    }

    if (barWrap) {
      const maxCost = Math.max(1, ...cmp.ranked.map((r) => r.monthlyTotal));
      barWrap.innerHTML = cmp.ranked
        .map((r, idx) => {
          const pct = Math.max(2, Math.round((r.monthlyTotal / maxCost) * 100));
          const fillClass =
            idx === 0 ? "winner" : idx === cmp.ranked.length - 1 ? "expensive" : "";
          return `
            <div class="bar-row">
              <div class="bar-label">#${r.rank} ${escapeHtml(r.shortName)}</div>
              <div class="bar-track"><div class="bar-fill ${fillClass}" style="width:${pct}%"></div></div>
              <div class="bar-val">${formatUsd(r.monthlyTotal)}</div>
            </div>
          `;
        })
        .join("");
    }

    if (tbody) {
      tbody.innerHTML = cmp.ranked
        .map((r, idx) => {
          const isWinner = idx === 0;
          const isFocus = focusProviders.includes(r.providerId);
          const rowClass = isWinner ? "row-winner" : isFocus ? "row-focus" : "";
          const badge = isWinner
            ? '<span class="badge badge-green">LOWEST</span>'
            : r.egressSharePct >= 70
              ? `<span class="badge badge-red">${r.egressSharePct}% EGRESS</span>`
              : `<span class="badge badge-amber">${r.egressSharePct}% EGRESS</span>`;
          const vsAws =
            r.providerId === "aws-s3"
              ? "Baseline"
              : r.savingsVsAwsMonthly >= 0
                ? `-${formatUsd(r.savingsVsAwsMonthly)} (-${r.savingsVsAwsPct}%)`
                : `+${formatUsd(Math.abs(r.savingsVsAwsMonthly))}`;

          return `
            <tr class="${rowClass}">
              <td><strong>#${r.rank} ${escapeHtml(r.name)}</strong> ${badge}</td>
              <td class="num">${formatUsd(r.storageCost)}</td>
              <td class="num">${formatUsd(r.egressCost)}</td>
              <td class="num">${formatUsd(r.opsCost)}</td>
              <td class="num"><strong>${formatUsd(r.monthlyTotal)}</strong></td>
              <td class="num">${formatUsd(r.annualTotal)}</td>
              <td class="num">${escapeHtml(vsAws)}</td>
            </tr>
          `;
        })
        .join("");
    }

    if (projBody) {
      const milestones = [0, 2, 5, 8, 11]; // Months 1, 3, 6, 9, 12
      projBody.innerHTML = milestones
        .map((i) => {
          const p = cmp.projection12m[i];
          return `
            <tr>
              <td>Month ${p.month}</td>
              <td class="num">${p.storageGb.toLocaleString("en-US")} GB</td>
              <td class="num">${p.egressGb.toLocaleString("en-US")} GB</td>
              <td class="num">${formatUsd(p.cheapestMonthly)}</td>
              <td class="num">${formatUsd(p.awsMonthly)}</td>
              <td class="num"><strong>${formatUsd(p.cumulativeSavings)}</strong></td>
            </tr>
          `;
        })
        .join("");
    }

    if (breakevenNote) {
      const be = computeR2VsB2EgressBreakeven(workload.storageGb);
      breakevenNote.textContent =
        `R2 vs B2 Breakeven: At ${be.storageGb.toLocaleString("en-US")} GB stored, Backblaze B2 includes ` +
        `${be.freeB2EgressGb.toLocaleString("en-US")} GB/mo free egress (3x storage). Cloudflare R2 becomes cheaper ` +
        `once monthly egress exceeds ~${be.breakevenEgressGb.toLocaleString("en-US")} GB (${be.multiplier}x storage) without Bandwidth Alliance.`;
    }
  }

  // Bind input events
  root.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  // Bind preset buttons
  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      if (storageEl) storageEl.value = p.storageGb;
      if (egressEl) egressEl.value = p.egressGb;
      if (classAEl) classAEl.value = p.classAMillions;
      if (classBEl) classBEl.value = p.classBMillions;
      if (cacheEl) cacheEl.value = p.cdnCacheHitPct;
      if (growthEl) growthEl.value = p.monthlyGrowthPct;
      root.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      render();
    });
  });

  // Export & Copy buttons
  const copyBtn = root.querySelector("#btn-copy-md");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (!lastComparison) return;
      const md = formatMarkdownReport(lastComparison);
      try {
        await navigator.clipboard.writeText(md);
        if (statusEl) statusEl.textContent = "Copied Markdown report to clipboard.";
      } catch {
        downloadText("cloud-egress-comparison.md", md, "text/markdown;charset=utf-8");
        if (statusEl) statusEl.textContent = "Downloaded cloud-egress-comparison.md.";
      }
    });
  }

  const csvBtn = root.querySelector("#btn-export-csv");
  if (csvBtn) {
    csvBtn.addEventListener("click", () => {
      if (!lastComparison) return;
      downloadText("cloud-egress-tco.csv", formatCsvReport(lastComparison), "text/csv;charset=utf-8");
      if (statusEl) statusEl.textContent = "Exported cloud-egress-tco.csv.";
    });
  }

  const jsonBtn = root.querySelector("#btn-export-json");
  if (jsonBtn) {
    jsonBtn.addEventListener("click", () => {
      if (!lastComparison) return;
      downloadText(
        "cloud-egress-tco.json",
        JSON.stringify(lastComparison, null, 2),
        "application/json;charset=utf-8"
      );
      if (statusEl) statusEl.textContent = "Exported cloud-egress-tco.json.";
    });
  }

  render();
}

function initDirectoryFilter() {
  const searchEl = document.querySelector("#guide-search");
  const catBtns = document.querySelectorAll("[data-cat-filter]");
  const cards = document.querySelectorAll(".guide-card[data-category]");
  if (!cards.length) return;

  let activeCat = "all";

  function applyFilter() {
    const q = (searchEl?.value || "").trim().toLowerCase();
    cards.forEach((card) => {
      const cat = card.dataset.category || "";
      const hay = (card.textContent || "").toLowerCase();
      const matchCat = activeCat === "all" || cat === activeCat;
      const matchText = !q || hay.includes(q);
      card.style.display = matchCat && matchText ? "" : "none";
    });
  }

  if (searchEl) searchEl.addEventListener("input", applyFilter);
  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.catFilter || "all";
      catBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyFilter();
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-egress-calc]").forEach(initCalculator);
  initDirectoryFilter();
});
