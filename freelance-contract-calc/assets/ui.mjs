/**
 * Global Freelance Rate, Retainer & SOW Hub — Browser UI Controller
 * Zero external CDN dependencies. Imports pure functions from ./engine.mjs.
 */
import {
  CURRENCY_SYMBOLS,
  LATE_FEE_JURISDICTIONS,
  calculateDayRate,
  calculateRetainer,
  calculateScopeCreep,
  calculateLateFee,
  calculateKillFee,
  generateSowClauses,
  formatMoney,
} from "./engine.mjs";

function $(id) {
  return document.getElementById(id);
}

function setText(id, text) {
  const el = $(id);
  if (el) el.textContent = text;
}

function initTabs() {
  const tabBtns = document.querySelectorAll("[data-tab-target]");
  if (!tabBtns.length) return;

  function activate(targetId) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.tabTarget === targetId;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll("[data-tab-panel]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.tabPanel === targetId);
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activate(btn.dataset.tabTarget);
      if (history.replaceState) {
        history.replaceState(null, "", `#${btn.dataset.tabTarget}`);
      }
    });
  });

  const hash = window.location.hash.replace(/^#/, "");
  if (hash && document.querySelector(`[data-tab-target="${hash}"]`)) {
    activate(hash);
  }
}

function initCalculatorApp() {
  const app = $("freelance-calc-app");
  if (!app) return;

  // 1. Day-Rate Calculator
  function runDayRate() {
    const currency = $("dr-currency")?.value || "USD";
    const res = calculateDayRate({
      targetAnnualIncome: $("dr-income")?.value,
      annualOverhead: $("dr-overhead")?.value,
      taxReservePct: $("dr-tax")?.value,
      workingWeeksPerYear: $("dr-weeks")?.value,
      billableHoursPerWeek: $("dr-hours-week")?.value,
      hoursPerDay: $("dr-hours-day")?.value,
      profitMarginPct: $("dr-margin")?.value,
      fxBufferPct: $("dr-fx")?.value,
    });
    setText("dr-out-hourly", formatMoney(res.hourlyRate, currency));
    setText("dr-out-day", formatMoney(res.dayRate, currency));
    setText("dr-out-weekly", formatMoney(res.weeklyRate, currency));
    setText("dr-out-gross", formatMoney(res.grossRevenueNeeded, currency));
    setText("dr-out-util", `${res.effectiveUtilizationPct}%`);
    setText("dr-out-billable-hrs", `${res.totalBillableHours} hrs/yr`);
  }

  // 2. Retainer Calculator
  function runRetainer() {
    const currency = $("rt-currency")?.value || "USD";
    const res = calculateRetainer({
      baseHourlyRate: $("rt-rate")?.value,
      monthlyHours: $("rt-hours")?.value,
      commitmentMonths: $("rt-months")?.value,
      discountPct: $("rt-discount")?.value,
      rolloverCapPct: $("rt-rollover")?.value,
      overageMultiplier: $("rt-overage-mult")?.value,
      overageHours: $("rt-overage-hrs")?.value,
    });
    setText("rt-out-monthly", formatMoney(res.monthlyRetainerFee, currency));
    setText("rt-out-eff-rate", `${formatMoney(res.discountedHourlyRate, currency)}/hr`);
    setText("rt-out-tcv", formatMoney(res.totalContractValue, currency));
    setText("rt-out-savings", `${formatMoney(res.clientSavingsPerMonth, currency)}/mo`);
    setText("rt-out-rollover", `${res.maxRolloverHours} hrs`);
    setText("rt-out-with-overage", formatMoney(res.totalMonthlyWithOverage, currency));
  }

  // 3. Scope Creep & Change Order Calculator
  function runScopeCreep() {
    const currency = $("sc-currency")?.value || "USD";
    const res = calculateScopeCreep({
      originalBudget: $("sc-orig-budget")?.value,
      originalHours: $("sc-orig-hours")?.value,
      extraHours: $("sc-extra-hours")?.value,
      hourlyRate: $("sc-hourly-override")?.value,
      urgencyTier: $("sc-urgency")?.value,
      pmOverheadPct: $("sc-pm-pct")?.value,
    });
    setText("sc-out-co-total", formatMoney(res.changeOrderTotal, currency));
    setText("sc-out-revised", formatMoney(res.revisedProjectTotal, currency));
    setText("sc-out-eff-rate", `${formatMoney(res.effectiveChangeHourlyRate, currency)}/hr`);
    setText("sc-out-increase", `+${res.budgetIncreasePct}%`);
    setText("sc-out-no-co", `${formatMoney(res.effectiveRateWithoutChangeOrder, currency)}/hr`);
    setText("sc-out-erosion", `-${formatMoney(res.hourlyRateErosion, currency)}/hr`);
  }

  // 4. Late Payment Fee Calculator
  function runLateFee() {
    const currency = $("lf-currency")?.value || "USD";
    const jur = $("lf-jurisdiction")?.value || "us_general";
    const res = calculateLateFee({
      invoiceAmount: $("lf-amount")?.value,
      daysOverdue: $("lf-days")?.value,
      gracePeriodDays: $("lf-grace")?.value,
      monthlyInterestPct: $("lf-monthly-pct")?.value,
      flatAdminFee: $("lf-flat-fee")?.value,
      compounding: $("lf-compounding")?.value,
      jurisdiction: jur,
    });
    setText("lf-out-fee", formatMoney(res.totalLateFee, currency));
    setText("lf-out-total", formatMoney(res.totalAmountDue, currency));
    setText("lf-out-billable-days", `${res.billableOverdueDays} days`);
    setText("lf-out-apr", `${res.annualizedAprPct}% APR`);
    setText("lf-out-note", res.jurisdictionNote);
  }

  // 5. Kill Fee Calculator
  function runKillFee() {
    const currency = $("kf-currency")?.value || "USD";
    const res = calculateKillFee({
      totalContractValue: $("kf-total")?.value,
      depositPaid: $("kf-deposit")?.value,
      workCompletedPct: $("kf-completed")?.value,
      killFeePctOfRemaining: $("kf-pct")?.value,
      killFeeModel: $("kf-model")?.value,
    });
    setText("kf-out-earned", formatMoney(res.earnedValue, currency));
    setText("kf-out-kill-fee", formatMoney(res.killFeeAmount, currency));
    setText("kf-out-payable", formatMoney(res.totalPayableOnTermination, currency));
    setText("kf-out-balance", formatMoney(res.balanceDueOrRefund, currency));
    setText("kf-out-action", res.settlementAction);
  }

  // Bind listeners
  document.querySelectorAll("[data-calc='day-rate']").forEach((el) => {
    el.addEventListener("input", runDayRate);
    el.addEventListener("change", runDayRate);
  });
  document.querySelectorAll("[data-calc='retainer']").forEach((el) => {
    el.addEventListener("input", runRetainer);
    el.addEventListener("change", runRetainer);
  });
  document.querySelectorAll("[data-calc='scope-creep']").forEach((el) => {
    el.addEventListener("input", runScopeCreep);
    el.addEventListener("change", runScopeCreep);
  });
  document.querySelectorAll("[data-calc='late-fee']").forEach((el) => {
    el.addEventListener("input", runLateFee);
    el.addEventListener("change", runLateFee);
  });
  $("lf-jurisdiction")?.addEventListener("change", (e) => {
    const info = LATE_FEE_JURISDICTIONS[e.target.value];
    if (info && $("lf-monthly-pct")) {
      $("lf-monthly-pct").value = String(info.defaultMonthlyPct);
    }
    runLateFee();
  });
  document.querySelectorAll("[data-calc='kill-fee']").forEach((el) => {
    el.addEventListener("input", runKillFee);
    el.addEventListener("change", runKillFee);
  });

  runDayRate();
  runRetainer();
  runScopeCreep();
  runLateFee();
  runKillFee();
}

function initSowApp() {
  const app = $("sow-generator-app");
  if (!app) return;

  function runSow() {
    const result = generateSowClauses({
      providerName: $("sow-provider")?.value || "Independent Studio LLC",
      clientName: $("sow-client")?.value || "Client Corp.",
      projectTitle: $("sow-title")?.value || "Consulting Engagement",
      currency: $("sow-currency")?.value || "USD",
      billingModel: $("sow-model")?.value || "fixed_milestone",
      totalFee: $("sow-fee")?.value,
      paymentTermsDays: $("sow-terms")?.value,
      depositPct: $("sow-deposit")?.value,
      revisionRounds: $("sow-revisions")?.value,
      lateFeeMonthlyPct: $("sow-late-pct")?.value,
      killFeePct: $("sow-kill-pct")?.value,
      ipTransferMode: $("sow-ip")?.value || "on_full_payment",
      crossBorderW8Ben: Boolean($("sow-w8ben")?.checked),
      deliverables: $("sow-deliverables")?.value || "",
      startDate: $("sow-start")?.value || "2026-12-01",
      endDate: $("sow-end")?.value || "2027-01-15",
    });

    const out = $("sow-output");
    if (out) out.textContent = result.fullText;
    setText("sow-section-count", `${result.sectionCount} clauses generated`);
  }

  document.querySelectorAll("[data-sow-input]").forEach((el) => {
    el.addEventListener("input", runSow);
    el.addEventListener("change", runSow);
  });

  $("sow-copy-btn")?.addEventListener("click", async () => {
    const text = $("sow-output")?.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      setText("sow-status", "Copied SOW clauses to clipboard.");
    } catch {
      setText("sow-status", "Select text in the box above and press Ctrl/Cmd+C.");
    }
  });

  $("sow-download-btn")?.addEventListener("click", () => {
    const text = $("sow-output")?.textContent || "";
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "freelance-sow-clauses.txt";
    a.click();
    URL.revokeObjectURL(url);
    setText("sow-status", "Downloaded freelance-sow-clauses.txt.");
  });

  runSow();
}

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initCalculatorApp();
  initSowApp();
});
