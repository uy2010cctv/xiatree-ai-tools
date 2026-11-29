import {
  describeCron,
  getNextRuns,
  lintCron,
  convertCronDialects,
  parseQuartzToUnix,
  buildCronExpression,
} from "./engine.mjs";

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Asia/Shanghai",
  "Australia/Sydney",
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function populateTimezoneSelect(selectEl) {
  if (!selectEl) return;
  const localTz = getBrowserTimeZone();
  const tzList = COMMON_TIMEZONES.includes(localTz)
    ? COMMON_TIMEZONES
    : [localTz, ...COMMON_TIMEZONES];
  selectEl.innerHTML = tzList
    .map((tz) => {
      const label = tz === localTz ? `${tz} (Local)` : tz;
      return `<option value="${escapeHtml(tz)}"${tz === localTz ? " selected" : ""}>${escapeHtml(label)}</option>`;
    })
    .join("");
}

function renderRunsTable(tbodyEl, sim) {
  if (!tbodyEl) return;
  if (!sim.valid) {
    tbodyEl.innerHTML = `<tr><td colspan="4" class="mono">Error: ${escapeHtml(sim.error)}</td></tr>`;
    return;
  }
  if (!sim.runs.length) {
    tbodyEl.innerHTML = `<tr><td colspan="4" class="mono">No matching execution dates found in the next 8 years.</td></tr>`;
    return;
  }
  tbodyEl.innerHTML = sim.runs
    .map(
      (r) =>
        `<tr><td class="mono">#${r.index}</td><td class="mono">${escapeHtml(r.utcLabel)}</td><td class="mono">${escapeHtml(r.localLabel)}</td><td class="mono">${escapeHtml(r.deltaHuman)}</td></tr>`
    )
    .join("");
}

function renderLintList(containerEl, warnings) {
  if (!containerEl) return;
  containerEl.innerHTML = warnings
    .map(
      (w) =>
        `<div class="lint-item lint-${escapeHtml(w.level)}"><strong>${escapeHtml(w.title)}:</strong> ${escapeHtml(w.detail)}</div>`
    )
    .join("");
}

function bindCopyButtons() {
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const el = document.getElementById(targetId);
      const text = el ? ("value" in el ? el.value : el.textContent) : "";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text.trim());
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1400);
      } catch {
        // Fallback no-op in restricted clipboard environments
      }
    });
  });

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy-text") || "";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1400);
      } catch {
        // Fallback no-op
      }
    });
  });
}

function initHomepageFilter() {
  const searchInput = document.getElementById("recipe-search");
  const chips = document.querySelectorAll(".filter-chip");
  const cards = document.querySelectorAll(".recipe-card[data-category]");
  const countEl = document.getElementById("recipe-count");
  if (!searchInput || !cards.length) return;

  let activeCat = "all";

  const applyFilter = () => {
    const q = searchInput.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const cat = card.getAttribute("data-category") || "";
      const hay = (card.getAttribute("data-search") || "").toLowerCase();
      const catOk = activeCat === "all" || cat === activeCat;
      const qOk = !q || hay.includes(q);
      const show = catOk && qOk;
      card.classList.toggle("hidden", !show);
      if (show) visible += 1;
    });
    if (countEl) {
      countEl.textContent = `Showing ${visible} of ${cards.length} cron recipes`;
    }
  };

  searchInput.addEventListener("input", applyFilter);
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeCat = chip.getAttribute("data-filter") || "all";
      applyFilter();
    });
  });
}

function initRecipeSimulator() {
  const exprInput = document.getElementById("sim-expr");
  const tzSelect = document.getElementById("sim-tz");
  const descEl = document.getElementById("sim-desc");
  const tbodyEl = document.getElementById("sim-runs-body");
  const lintEl = document.getElementById("sim-lints");
  if (!exprInput || !tbodyEl) return;

  populateTimezoneSelect(tzSelect);

  const update = () => {
    const expr = exprInput.value.trim();
    const tz = tzSelect ? tzSelect.value : "UTC";
    const sim = getNextRuns(expr, { count: 10, fromDate: new Date(), timeZone: tz });
    if (descEl) {
      descEl.textContent = sim.valid ? sim.description : `Invalid expression: ${sim.error}`;
    }
    renderRunsTable(tbodyEl, sim);
    renderLintList(lintEl, lintCron(expr));
  };

  exprInput.addEventListener("input", update);
  if (tzSelect) tzSelect.addEventListener("change", update);
  update();
}

function initCronBuilderPage() {
  const root = document.getElementById("cron-builder-app");
  if (!root) return;

  const minIn = document.getElementById("cb-min");
  const hrIn = document.getElementById("cb-hr");
  const domIn = document.getElementById("cb-dom");
  const monIn = document.getElementById("cb-mon");
  const dowIn = document.getElementById("cb-dow");
  const rawIn = document.getElementById("cb-raw");
  const tzSelect = document.getElementById("cb-tz");
  const descEl = document.getElementById("cb-desc");
  const tbodyEl = document.getElementById("cb-runs-body");
  const lintEl = document.getElementById("cb-lints");
  const ghaEl = document.getElementById("cb-gha");
  const quartzEl = document.getElementById("cb-quartz");
  const k8sEl = document.getElementById("cb-k8s");
  const crontabEl = document.getElementById("cb-crontab");

  populateTimezoneSelect(tzSelect);

  const renderExpression = (expr) => {
    const tz = tzSelect ? tzSelect.value : "UTC";
    const parts = expr.trim().replace(/\s+/g, " ").split(" ");
    const res =
      parts.length === 5
        ? buildCronExpression({
            minute: parts[0],
            hour: parts[1],
            dom: parts[2],
            month: parts[3],
            dow: parts[4],
            timeZone: tz,
            fromDate: new Date(),
          })
        : { valid: false, error: "Enter a 5-field cron expression or valid @macro." };

    if (!res.valid) {
      const simFallback = getNextRuns(expr, { count: 10, fromDate: new Date(), timeZone: tz });
      if (simFallback.valid) {
        const dialects = convertCronDialects(simFallback.normalized);
        if (descEl) descEl.textContent = simFallback.description;
        renderRunsTable(tbodyEl, simFallback);
        renderLintList(lintEl, lintCron(simFallback.normalized));
        if (ghaEl) ghaEl.textContent = dialects.githubActionsYaml;
        if (quartzEl) quartzEl.textContent = `6-field: ${dialects.quartz6}\n7-field: ${dialects.quartz7}\nAWS EventBridge: ${dialects.awsEventBridge}`;
        if (k8sEl) k8sEl.textContent = dialects.kubernetesYaml;
        if (crontabEl) crontabEl.textContent = dialects.crontabLine;
        return;
      }
      if (descEl) descEl.textContent = `Error: ${res.error}`;
      renderRunsTable(tbodyEl, { valid: false, error: res.error, runs: [] });
      renderLintList(lintEl, [{ level: "error", title: "Parse Error", detail: res.error }]);
      return;
    }

    if (descEl) descEl.textContent = res.description;
    renderRunsTable(tbodyEl, { valid: true, runs: res.runs });
    renderLintList(lintEl, res.warnings);
    if (ghaEl) ghaEl.textContent = res.dialects.githubActionsYaml;
    if (quartzEl) {
      quartzEl.textContent = `6-field: ${res.dialects.quartz6}\n7-field: ${res.dialects.quartz7}\nAWS EventBridge: ${res.dialects.awsEventBridge}`;
    }
    if (k8sEl) k8sEl.textContent = res.dialects.kubernetesYaml;
    if (crontabEl) crontabEl.textContent = res.dialects.crontabLine;
  };

  const syncFromFields = () => {
    const expr = `${minIn.value.trim() || "*"} ${hrIn.value.trim() || "*"} ${domIn.value.trim() || "*"} ${monIn.value.trim() || "*"} ${dowIn.value.trim() || "*"}`;
    rawIn.value = expr;
    renderExpression(expr);
  };

  [minIn, hrIn, domIn, monIn, dowIn].forEach((el) => {
    if (el) el.addEventListener("input", syncFromFields);
  });

  rawIn.addEventListener("input", () => {
    const parts = rawIn.value.trim().replace(/\s+/g, " ").split(" ");
    if (parts.length === 5) {
      minIn.value = parts[0];
      hrIn.value = parts[1];
      domIn.value = parts[2];
      monIn.value = parts[3];
      dowIn.value = parts[4];
    }
    renderExpression(rawIn.value);
  });

  if (tzSelect) tzSelect.addEventListener("change", () => renderExpression(rawIn.value));

  document.querySelectorAll("[data-preset-expr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.getAttribute("data-preset-expr");
      rawIn.value = preset;
      const parts = preset.split(" ");
      if (parts.length === 5) {
        minIn.value = parts[0];
        hrIn.value = parts[1];
        domIn.value = parts[2];
        monIn.value = parts[3];
        dowIn.value = parts[4];
      }
      renderExpression(preset);
    });
  });

  renderExpression(rawIn.value);
}

function initConverterPage() {
  const root = document.getElementById("cron-converter-app");
  if (!root) return;

  const unixIn = document.getElementById("conv-unix-in");
  const unixOutQuartz = document.getElementById("conv-out-quartz");
  const unixOutGha = document.getElementById("conv-out-gha");
  const unixOutAws = document.getElementById("conv-out-aws");
  const unixOutK8s = document.getElementById("conv-out-k8s");
  const unixNotes = document.getElementById("conv-unix-notes");

  const quartzIn = document.getElementById("conv-quartz-in");
  const quartzOutUnix = document.getElementById("conv-out-unix");
  const quartzOutGha = document.getElementById("conv-out-q-gha");
  const quartzDesc = document.getElementById("conv-q-desc");
  const quartzNotes = document.getElementById("conv-quartz-notes");

  const updateUnix = () => {
    const res = convertCronDialects(unixIn.value);
    if (!res.valid) {
      unixOutQuartz.textContent = `Error: ${res.error}`;
      unixOutGha.textContent = "";
      unixOutAws.textContent = "";
      unixOutK8s.textContent = "";
      unixNotes.innerHTML = `<div class="lint-item lint-error">${escapeHtml(res.error)}</div>`;
      return;
    }
    unixOutQuartz.textContent = `6-field: ${res.quartz6}\n7-field: ${res.quartz7}`;
    unixOutGha.textContent = res.githubActionsYaml;
    unixOutAws.textContent = res.awsEventBridge;
    unixOutK8s.textContent = res.kubernetesYaml;
    unixNotes.innerHTML = res.notes
      .map((n) => `<div class="lint-item lint-info">${escapeHtml(n)}</div>`)
      .join("");
  };

  const updateQuartz = () => {
    const res = parseQuartzToUnix(quartzIn.value);
    if (!res.valid) {
      quartzOutUnix.textContent = `Error: ${res.error}`;
      quartzOutGha.textContent = "";
      quartzDesc.textContent = "";
      quartzNotes.innerHTML = `<div class="lint-item lint-error">${escapeHtml(res.error)}</div>`;
      return;
    }
    quartzOutUnix.textContent = res.unix;
    quartzOutGha.textContent = res.githubActionsYaml;
    quartzDesc.textContent = res.description;
    quartzNotes.innerHTML =
      res.warnings.length > 0
        ? res.warnings
            .map((w) => `<div class="lint-item lint-warn">${escapeHtml(w)}</div>`)
            .join("")
        : `<div class="lint-item lint-ok">Cleanly converted from Quartz to 5-field Unix &amp; GitHub Actions syntax.</div>`;
  };

  unixIn.addEventListener("input", updateUnix);
  quartzIn.addEventListener("input", updateQuartz);
  updateUnix();
  updateQuartz();
}

document.addEventListener("DOMContentLoaded", () => {
  bindCopyButtons();
  initHomepageFilter();
  initRecipeSimulator();
  initCronBuilderPage();
  initConverterPage();
});
