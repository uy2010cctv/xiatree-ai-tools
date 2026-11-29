/**
 * DevCalc Hub — Browser UI Bindings (Zero-CDN ESM)
 * Imports pure engines from ./engines.mjs and binds interactive controls per page.
 */
import {
  LLM_MODELS,
  GPU_CATALOG,
  REGEX_LIBRARY,
  calcLlmApiPricing,
  calcGpuVramAndTco,
  calcUsContractorRate,
  projectSaasMrr,
  inspectCronExpression,
  scanEnvSecrets,
  analyzeSqlAndAdviseIndexes,
  decodeJwtToken,
  jsonToTypeScriptAndZod,
  convertHarOrFetch,
  debugRegex,
  estimateMarkdownTokens,
} from './engines.mjs';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtUsd(n, digits = 2) {
  if (!Number.isFinite(n)) return '∞';
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fmtInt(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

function showToast(msg) {
  const existing = $('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

async function copyText(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(label);
  }
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${filename}`);
}

// ---------------------------------------------------------------------------
// Homepage Search & Category Filter
// ---------------------------------------------------------------------------
function initHome() {
  const search = $('#hub-search');
  const cards = $$('.tool-card');
  const catBtns = $$('.cat-btn');
  let activeCat = 'all';

  function applyFilter() {
    const q = (search?.value || '').trim().toLowerCase();
    cards.forEach((card) => {
      const cat = card.dataset.category || '';
      const text = card.textContent.toLowerCase();
      const matchCat = activeCat === 'all' || cat === activeCat;
      const matchQ = !q || text.includes(q);
      card.style.display = matchCat && matchQ ? '' : 'none';
    });
  }

  search?.addEventListener('input', applyFilter);
  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      catBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCat = btn.dataset.cat || 'all';
      applyFilter();
    });
  });
}

// ---------------------------------------------------------------------------
// 1. LLM API Pricing Calculator
// ---------------------------------------------------------------------------
function initLlmPricing() {
  let latest = null;
  const sel = $('#llm-model');
  if (sel && sel.options.length === 0) {
    LLM_MODELS.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.name} ($${m.inputPer1M}/$${m.outputPer1M} per 1M)`;
      if (m.id === 'claude-3-7-sonnet') opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function render() {
    latest = calcLlmApiPricing({
      modelId: $('#llm-model').value,
      requestsPerDay: $('#llm-req-day').value,
      avgInputTokens: $('#llm-in-tok').value,
      avgOutputTokens: $('#llm-out-tok').value,
      cacheHitRatePct: $('#llm-cache').value,
    });
    const s = latest.selected;
    $('#llm-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Monthly Cost (${esc(s.name)})</div><div class="kpi-value">${fmtUsd(s.monthlyCost)}</div><div class="kpi-sub">${fmtUsd(s.dailyCost)} / day</div></div>
      <div class="kpi"><div class="kpi-label">Cost / 1,000 Requests</div><div class="kpi-value">${fmtUsd(s.costPerRequest * 1000, 3)}</div><div class="kpi-sub">${fmtInt(latest.monthlyRequests)} req/mo</div></div>
      <div class="kpi"><div class="kpi-label">Cache Savings / Mo</div><div class="kpi-value">${fmtUsd(s.cacheSavingsMonthly)}</div><div class="kpi-sub">Prompt caching impact</div></div>
      <div class="kpi"><div class="kpi-label">Cheapest Option</div><div class="kpi-value">${fmtUsd(latest.cheapest.monthlyCost)}</div><div class="kpi-sub">${esc(latest.cheapest.name)}</div></div>
    `;
    $('#llm-table-body').innerHTML = latest.comparison.map((m) => `
      <tr class="${m.id === s.id ? 'highlight-row' : ''}">
        <td><strong>${esc(m.name)}</strong></td>
        <td>${esc(m.provider)}</td>
        <td>$${m.inputPer1M.toFixed(2)} / $${m.outputPer1M.toFixed(2)}</td>
        <td>${fmtUsd(m.dailyCost)}</td>
        <td><strong>${fmtUsd(m.monthlyCost)}</strong></td>
        <td>${fmtUsd(m.annualCost, 0)}</td>
      </tr>
    `).join('');
  }

  $$('#tool-inputs input, #tool-inputs select').forEach((el) => el.addEventListener('input', render));
  $('#btn-copy')?.addEventListener('click', () => {
    const md = latest.comparison.map((m) => `| ${m.name} | ${fmtUsd(m.dailyCost)} | ${fmtUsd(m.monthlyCost)} | ${fmtUsd(m.annualCost, 0)} |`).join('\n');
    copyText(`| Model | Daily | Monthly | Annual |\n|---|---|---|---|\n${md}`, 'Copied Markdown table');
  });
  $('#btn-export')?.addEventListener('click', () => {
    const csv = ['Model,Provider,DailyUSD,MonthlyUSD,AnnualUSD', ...latest.comparison.map((m) => `"${m.name}","${m.provider}",${m.dailyCost.toFixed(2)},${m.monthlyCost.toFixed(2)},${m.annualCost.toFixed(2)}`)].join('\n');
    downloadFile('llm-api-pricing-estimate.csv', csv, 'text/csv');
  });
  render();
}

// ---------------------------------------------------------------------------
// 2. GPU VRAM & TCO Calculator
// ---------------------------------------------------------------------------
function initGpuVram() {
  let latest = null;
  const sel = $('#gpu-type');
  if (sel && sel.options.length === 0) {
    GPU_CATALOG.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = `${g.name} ($${g.hourlyUsd}/hr)`;
      if (g.id === 'a100-80gb') opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function render() {
    latest = calcGpuVramAndTco({
      paramsBillions: $('#gpu-params').value,
      quant: $('#gpu-quant').value,
      contextLength: $('#gpu-ctx').value,
      batchSize: $('#gpu-batch').value,
      gpuId: $('#gpu-type').value,
      hoursPerDay: $('#gpu-hours').value,
    });
    const s = latest.selected;
    $('#gpu-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Total VRAM Needed</div><div class="kpi-value">${latest.totalVramGb.toFixed(1)} GiB</div><div class="kpi-sub">Weights ${latest.weightsGb.toFixed(1)} + KV ${latest.kvCacheGb.toFixed(1)} GiB</div></div>
      <div class="kpi"><div class="kpi-label">GPUs Required</div><div class="kpi-value">${s.gpusRequired}×</div><div class="kpi-sub">${esc(s.name)} (${s.utilizationPct.toFixed(0)}% util)</div></div>
      <div class="kpi"><div class="kpi-label">Monthly Cloud TCO</div><div class="kpi-value">${fmtUsd(s.monthlyCost, 0)}</div><div class="kpi-sub">${fmtUsd(s.hourlyCost)} / hr</div></div>
      <div class="kpi"><div class="kpi-label">Lowest-Cost Cluster</div><div class="kpi-value">${fmtUsd(latest.cheapest.monthlyCost, 0)}</div><div class="kpi-sub">${latest.cheapest.gpusRequired}× ${esc(latest.cheapest.name)}</div></div>
    `;
    $('#gpu-table-body').innerHTML = latest.comparison.map((g) => `
      <tr class="${g.id === s.id ? 'highlight-row' : ''}">
        <td><strong>${esc(g.name)}</strong></td>
        <td>${g.gpusRequired}× (${g.totalClusterVramGb} GB)</td>
        <td>${g.utilizationPct.toFixed(1)}%</td>
        <td>${fmtUsd(g.hourlyCost)}/hr</td>
        <td><strong>${fmtUsd(g.monthlyCost, 0)}</strong></td>
      </tr>
    `).join('');
  }

  $$('#tool-inputs input, #tool-inputs select').forEach((el) => el.addEventListener('input', render));
  $('#btn-copy')?.addEventListener('click', () => copyText(JSON.stringify(latest, null, 2), 'Copied JSON estimate'));
  $('#btn-export')?.addEventListener('click', () => downloadFile('gpu-vram-tco.json', JSON.stringify(latest, null, 2), 'application/json'));
  render();
}

// ---------------------------------------------------------------------------
// 3. US 1099 / Global Contractor Rate Calculator
// ---------------------------------------------------------------------------
function initContractorRate() {
  let latest = null;
  function render() {
    latest = calcUsContractorRate({
      targetNetAnnual: $('#cr-net').value,
      billableHoursPerWeek: $('#cr-hours').value,
      weeksOffPerYear: $('#cr-weeks').value,
      annualExpenses: $('#cr-expenses').value,
      contractorType: $('#cr-type').value,
      federalTaxRatePct: $('#cr-fed').value,
      stateTaxRatePct: $('#cr-state').value,
    });
    $('#cr-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Recommended Hourly</div><div class="kpi-value">${fmtUsd(latest.recommendedHourlyRate)}</div><div class="kpi-sub">Floor: ${fmtUsd(latest.minHourlyRate)}/hr (+15% buffer)</div></div>
      <div class="kpi"><div class="kpi-label">Day Rate (8h)</div><div class="kpi-value">${fmtUsd(latest.dayRate, 0)}</div><div class="kpi-sub">Monthly retainer: ${fmtUsd(latest.monthlyRetainer, 0)}</div></div>
      <div class="kpi"><div class="kpi-label">Gross Revenue Needed</div><div class="kpi-value">${fmtUsd(latest.grossAnnualRevenue, 0)}</div><div class="kpi-sub">${fmtInt(latest.billableHoursPerYear)} billable hrs/yr</div></div>
      <div class="kpi"><div class="kpi-label">Estimated Annual Taxes</div><div class="kpi-value">${fmtUsd(latest.totalTaxAnnual, 0)}</div><div class="kpi-sub">SE: ${fmtUsd(latest.seTaxAnnual, 0)} · Eff: ${latest.effectiveTaxRatePct.toFixed(1)}%</div></div>
    `;
  }
  $$('#tool-inputs input, #tool-inputs select').forEach((el) => el.addEventListener('input', render));
  $('#btn-copy')?.addEventListener('click', () => {
    const txt = `Recommended Hourly: ${fmtUsd(latest.recommendedHourlyRate)}/hr\nDay Rate: ${fmtUsd(latest.dayRate, 0)}\nGross Annual Needed: ${fmtUsd(latest.grossAnnualRevenue, 0)}\nSE Tax: ${fmtUsd(latest.seTaxAnnual, 0)}\nIncome Tax: ${fmtUsd(latest.incomeTaxAnnual, 0)}\nTarget Net Take-Home: ${fmtUsd(latest.netTakeHome, 0)}`;
    copyText(txt, 'Copied rate summary');
  });
  $('#btn-export')?.addEventListener('click', () => downloadFile('contractor-rate-plan.json', JSON.stringify(latest, null, 2), 'application/json'));
  render();
}

// ---------------------------------------------------------------------------
// 4. SaaS MRR, Churn, LTV:CAC & Runway Projector
// ---------------------------------------------------------------------------
function initSaasProjector() {
  let latest = null;
  function render() {
    latest = projectSaasMrr({
      startingMrr: $('#saas-mrr').value,
      newMrrPerMonth: $('#saas-new').value,
      monthlyChurnPct: $('#saas-churn').value,
      monthlyExpansionPct: $('#saas-exp').value,
      grossMarginPct: $('#saas-margin').value,
      cac: $('#saas-cac').value,
      arpu: $('#saas-arpu').value,
      cashOnHand: $('#saas-cash').value,
      monthlyBurn: $('#saas-burn').value,
      months: 24,
    });
    const runwayStr = latest.runwayMonths === null ? '24+ mo (Safe)' : `${latest.runwayMonths} mo`;
    $('#saas-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Month 24 MRR / ARR</div><div class="kpi-value">${fmtUsd(latest.monthEndMrr, 0)}</div><div class="kpi-sub">ARR: ${fmtUsd(latest.monthEndArr, 0)}</div></div>
      <div class="kpi"><div class="kpi-label">LTV : CAC Ratio</div><div class="kpi-value">${Number.isFinite(latest.ltvCacRatio) ? latest.ltvCacRatio.toFixed(1) + 'x' : '∞'}</div><div class="kpi-sub">LTV ${fmtUsd(latest.ltv, 0)} · Payback ${latest.cacPaybackMonths.toFixed(1)} mo</div></div>
      <div class="kpi"><div class="kpi-label">Net Dollar Retention</div><div class="kpi-value">${latest.netDollarRetentionPct.toFixed(1)}%</div><div class="kpi-sub">Monthly retention rate</div></div>
      <div class="kpi"><div class="kpi-label">Cash Runway</div><div class="kpi-value">${runwayStr}</div><div class="kpi-sub">${latest.breakEvenMonth ? `Cash-flow positive M${latest.breakEvenMonth}` : 'Not break-even in 24m'}</div></div>
    `;
    $('#saas-table-body').innerHTML = latest.timeline.filter((r) => r.month % 3 === 0 || r.month === 1).map((r) => `
      <tr>
        <td>Month ${r.month}</td>
        <td>${fmtUsd(r.endingMrr, 0)}</td>
        <td>${fmtUsd(r.arr, 0)}</td>
        <td>${fmtUsd(r.churnedMrr, 0)}</td>
        <td>${fmtUsd(r.netCashFlow, 0)}</td>
        <td><strong>${fmtUsd(r.endingCash, 0)}</strong></td>
      </tr>
    `).join('');
  }
  $$('#tool-inputs input').forEach((el) => el.addEventListener('input', render));
  $('#btn-copy')?.addEventListener('click', () => copyText(JSON.stringify({ summary: { month24Mrr: latest.monthEndMrr, ltv: latest.ltv, ltvCac: latest.ltvCacRatio, runwayMonths: latest.runwayMonths } }, null, 2), 'Copied SaaS summary'));
  $('#btn-export')?.addEventListener('click', () => {
    const csv = ['Month,StartMRR,ChurnedMRR,ExpansionMRR,NewMRR,EndingMRR,ARR,NetCashFlow,EndingCash', ...latest.timeline.map((r) => [r.month, r.startMrr.toFixed(2), r.churnedMrr.toFixed(2), r.expansionMrr.toFixed(2), r.newMrr.toFixed(2), r.endingMrr.toFixed(2), r.arr.toFixed(2), r.netCashFlow.toFixed(2), r.endingCash.toFixed(2)].join(','))].join('\n');
    downloadFile('saas-24m-projection.csv', csv, 'text/csv');
  });
  render();
}

// ---------------------------------------------------------------------------
// 5. Cron Expression Inspector
// ---------------------------------------------------------------------------
function initCronInspector() {
  let latest = null;
  function render() {
    latest = inspectCronExpression($('#cron-expr').value, { count: 10 });
    const errEl = $('#cron-error');
    if (!latest.valid) {
      errEl.innerHTML = `<div class="alert-error">${esc(latest.error)}</div>`;
      $('#cron-human').textContent = 'Invalid expression';
      $('#cron-runs').innerHTML = '';
      return;
    }
    errEl.innerHTML = '';
    $('#cron-human').textContent = latest.human;
    $('#cron-runs').innerHTML = latest.runs.map((r, i) => `
      <tr>
        <td>#${i + 1}</td>
        <td><code>${esc(r.utcIso)}</code></td>
        <td>${esc(new Date(r.epochMs).toLocaleString())}</td>
      </tr>
    `).join('');
  }
  $('#cron-expr')?.addEventListener('input', render);
  $$('[data-cron-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#cron-expr').value = btn.dataset.cronPreset;
      render();
    });
  });
  $('#btn-copy')?.addEventListener('click', () => {
    if (!latest?.valid) return;
    copyText(`${latest.normalized}\n# ${latest.human}\n` + latest.runs.map((r) => r.utcIso).join('\n'), 'Copied schedule');
  });
  render();
}

// ---------------------------------------------------------------------------
// 6. Local .env Secret Leak Scanner
// ---------------------------------------------------------------------------
function initEnvScanner() {
  let latest = null;
  function render() {
    latest = scanEnvSecrets($('#env-input').value);
    $('#env-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Risk Score</div><div class="kpi-value">${latest.riskScore} / 100</div><div class="kpi-sub">${latest.findings.length} potential leaks</div></div>
      <div class="kpi"><div class="kpi-label">Critical Leaks</div><div class="kpi-value">${latest.counts.critical}</div><div class="kpi-sub">API keys / DB passwords</div></div>
      <div class="kpi"><div class="kpi-label">High Severity</div><div class="kpi-value">${latest.counts.high}</div><div class="kpi-sub">Hardcoded secrets</div></div>
      <div class="kpi"><div class="kpi-label">Lines Scanned</div><div class="kpi-value">${latest.totalLines}</div><div class="kpi-sub">100% browser-local</div></div>
    `;
    $('#env-findings').innerHTML = latest.findings.length === 0
      ? '<tr><td colspan="5"><span class="badge badge-ok">CLEAN</span> No hardcoded secrets detected.</td></tr>'
      : latest.findings.map((f) => `
        <tr>
          <td>L${f.line}</td>
          <td><span class="badge badge-${f.severity.toLowerCase()}">${esc(f.severity)}</span></td>
          <td><code>${esc(f.key)}</code></td>
          <td>${esc(f.rule)}</td>
          <td><code>${esc(f.preview)}</code></td>
        </tr>
      `).join('');
    $('#env-example-out').textContent = latest.envExample;
  }
  $('#env-input')?.addEventListener('input', render);
  $('#btn-copy')?.addEventListener('click', () => copyText(latest.envExample, 'Copied .env.example'));
  $('#btn-export')?.addEventListener('click', () => downloadFile('.env.example', latest.envExample));
  render();
}

// ---------------------------------------------------------------------------
// 7. SQL Anti-Pattern & ESR Index Advisor
// ---------------------------------------------------------------------------
function initSqlAdvisor() {
  let latest = null;
  function render() {
    latest = analyzeSqlAndAdviseIndexes($('#sql-input').value);
    $('#sql-issues').innerHTML = latest.issues.length === 0
      ? '<p><span class="badge badge-ok">LOOKS GOOD</span> No major anti-patterns detected in this query.</p>'
      : latest.issues.map((iss) => `
        <div style="margin-bottom:10px;">
          <span class="badge badge-${iss.severity.toLowerCase()}">${esc(iss.severity)}</span>
          <strong>${esc(iss.title)}</strong>
          <div style="color:var(--muted);font-size:0.88rem;margin-top:2px;">${esc(iss.detail)}</div>
        </div>
      `).join('');

    $('#sql-esr').innerHTML = latest.recommendations.length === 0
      ? '<p style="color:var(--muted);">Add a <code>WHERE</code> or <code>ORDER BY</code> clause to generate ESR composite index DDL.</p>'
      : latest.recommendations.map((rec) => `
        <div style="margin-bottom:12px;">
          <strong>${esc(rec.engine)}</strong> — <span style="color:var(--muted);font-size:0.86rem;">${esc(rec.rationale)}</span>
          <pre class="code-out">${esc(rec.ddl)}</pre>
        </div>
      `).join('');
  }
  $('#sql-input')?.addEventListener('input', render);
  $('#btn-copy')?.addEventListener('click', () => {
    const ddl = latest.recommendations.map((r) => `-- ${r.engine}\n${r.ddl}`).join('\n\n') || '-- No index DDL generated';
    copyText(ddl, 'Copied index DDL');
  });
  $('#btn-export')?.addEventListener('click', () => {
    const ddl = latest.recommendations.map((r) => `-- ${r.engine}\n${r.ddl}`).join('\n\n');
    downloadFile('recommended-indexes.sql', ddl);
  });
  render();
}

// ---------------------------------------------------------------------------
// 8. Offline JWT Decoder & Inspector
// ---------------------------------------------------------------------------
function initJwtDecoder() {
  let latest = null;
  function render() {
    latest = decodeJwtToken($('#jwt-input').value);
    if (!latest.valid) {
      $('#jwt-status').innerHTML = `<div class="alert-error">${esc(latest.error)}</div>`;
      $('#jwt-header').textContent = '';
      $('#jwt-payload').textContent = '';
      $('#jwt-warnings').innerHTML = '';
      return;
    }
    const badgeClass = latest.status === 'VALID' ? 'badge-valid' : latest.status === 'EXPIRED' ? 'badge-expired' : 'badge-medium';
    const rem = latest.secondsRemaining !== null ? ` (${latest.secondsRemaining > 0 ? `expires in ${Math.round(latest.secondsRemaining / 60)} min` : `expired ${Math.round(Math.abs(latest.secondsRemaining) / 60)} min ago`})` : '';
    $('#jwt-status').innerHTML = `<span class="badge ${badgeClass}">${esc(latest.status)}</span> <span style="color:var(--muted);font-size:0.9rem;">alg: <code>${esc(latest.header.alg || 'none')}</code>${esc(rem)}</span>`;
    $('#jwt-header').textContent = JSON.stringify(latest.header, null, 2);
    $('#jwt-payload').textContent = JSON.stringify(latest.payload, null, 2);
    $('#jwt-warnings').innerHTML = latest.warnings.length === 0
      ? '<span class="badge badge-ok">NO SECURITY WARNINGS</span>'
      : latest.warnings.map((w) => `<div style="margin-top:6px;"><span class="badge badge-high">WARN</span> ${esc(w)}</div>`).join('');
  }
  $('#jwt-input')?.addEventListener('input', render);
  $('#btn-copy')?.addEventListener('click', () => {
    if (latest?.valid) copyText(JSON.stringify(latest.payload, null, 2), 'Copied JWT payload JSON');
  });
  render();
}

// ---------------------------------------------------------------------------
// 9. JSON to TypeScript & Zod Generator
// ---------------------------------------------------------------------------
function initJsonToTsZod() {
  let latest = null;
  function render() {
    latest = jsonToTypeScriptAndZod($('#json-input').value, $('#json-root').value);
    if (!latest.valid) {
      $('#json-error').innerHTML = `<div class="alert-error">${esc(latest.error)}</div>`;
      $('#ts-out').textContent = '';
      $('#zod-out').textContent = '';
      return;
    }
    $('#json-error').innerHTML = '';
    $('#ts-out').textContent = latest.typescript;
    $('#zod-out').textContent = latest.zod;
  }
  $('#json-input')?.addEventListener('input', render);
  $('#json-root')?.addEventListener('input', render);
  $('#btn-copy-ts')?.addEventListener('click', () => latest?.valid && copyText(latest.typescript, 'Copied TypeScript'));
  $('#btn-copy-zod')?.addEventListener('click', () => latest?.valid && copyText(latest.zod, 'Copied Zod schema'));
  $('#btn-export')?.addEventListener('click', () => latest?.valid && downloadFile(`${latest.rootName}.schema.ts`, `${latest.typescript}\n\n${latest.zod}`));
  render();
}

// ---------------------------------------------------------------------------
// 10. HAR / Fetch to cURL & Playwright Converter
// ---------------------------------------------------------------------------
function initHarConverter() {
  let latest = null;
  function render() {
    latest = convertHarOrFetch($('#har-input').value, { ignoreStaticAssets: $('#har-filter').checked });
    if (!latest.valid) {
      $('#har-error').innerHTML = `<div class="alert-error">${esc(latest.error)}</div>`;
      $('#curl-out').textContent = '';
      $('#pw-out').textContent = '';
      return;
    }
    $('#har-error').innerHTML = '';
    $('#har-meta').textContent = `Parsed ${latest.requests.length} request(s) from ${latest.sourceType.toUpperCase()}.`;
    $('#curl-out').textContent = latest.curl;
    $('#pw-out').textContent = latest.playwright;
  }
  $('#har-input')?.addEventListener('input', render);
  $('#har-filter')?.addEventListener('change', render);
  $('#btn-copy-curl')?.addEventListener('click', () => latest?.valid && copyText(latest.curl, 'Copied cURL'));
  $('#btn-copy-pw')?.addEventListener('click', () => latest?.valid && copyText(latest.playwright, 'Copied Playwright test'));
  $('#btn-export')?.addEventListener('click', () => latest?.valid && downloadFile('api-replay.spec.ts', latest.playwright));
  render();
}

// ---------------------------------------------------------------------------
// 11. Interactive JavaScript Regex Debugger
// ---------------------------------------------------------------------------
function initRegexDebugger() {
  let latest = null;
  const libEl = $('#regex-library');
  if (libEl && libEl.children.length === 0) {
    REGEX_LIBRARY.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = item.name;
      btn.addEventListener('click', () => {
        $('#re-pattern').value = item.pattern;
        $('#re-flags').value = item.flags;
        $('#re-text').value = item.sample;
        render();
      });
      libEl.appendChild(btn);
    });
  }

  function render() {
    latest = debugRegex($('#re-pattern').value, $('#re-flags').value, $('#re-text').value);
    if (!latest.valid) {
      $('#re-error').innerHTML = `<div class="alert-error">${esc(latest.error)}</div>`;
      $('#re-matches').innerHTML = '';
      return;
    }
    $('#re-error').innerHTML = '';
    $('#re-count').textContent = `${latest.matchCount} match(es)`;
    $('#re-matches').innerHTML = latest.matches.length === 0
      ? '<tr><td colspan="4" style="color:var(--muted);">No matches found.</td></tr>'
      : latest.matches.map((m, i) => `
        <tr>
          <td>#${i + 1}</td>
          <td><code>${esc(m.match)}</code></td>
          <td>${m.index}..${m.index + m.length}</td>
          <td><code>${esc(m.namedGroups ? JSON.stringify(m.namedGroups) : JSON.stringify(m.groups))}</code></td>
        </tr>
      `).join('');
    $('#re-explain').innerHTML = latest.explanations.map((e) => `<span class="pill"><code>${esc(e.token)}</code> ${esc(e.meaning)}</span>`).join(' ');
  }
  ['#re-pattern', '#re-flags', '#re-text'].forEach((id) => $(id)?.addEventListener('input', render));
  $('#btn-copy')?.addEventListener('click', () => copyText(`/${$('#re-pattern').value}/${$('#re-flags').value}`, 'Copied regex literal'));
  render();
}

// ---------------------------------------------------------------------------
// 12. Prompt / Markdown Token Estimator
// ---------------------------------------------------------------------------
function initMarkdownTokens() {
  let latest = null;
  function render() {
    latest = estimateMarkdownTokens($('#md-input').value);
    $('#md-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">GPT-4o Tokens (est.)</div><div class="kpi-value">${fmtInt(latest.gpt4oTokens)}</div><div class="kpi-sub">o200k_base heuristic</div></div>
      <div class="kpi"><div class="kpi-label">Claude 3.7 Tokens</div><div class="kpi-value">${fmtInt(latest.claudeTokens)}</div><div class="kpi-sub">Gemini 2.5: ~${fmtInt(latest.geminiTokens)}</div></div>
      <div class="kpi"><div class="kpi-label">Words / Chars</div><div class="kpi-value">${fmtInt(latest.words)}</div><div class="kpi-sub">${fmtInt(latest.chars)} chars · ${latest.lines} lines</div></div>
      <div class="kpi"><div class="kpi-label">HTML Cleanup Savings</div><div class="kpi-value">${latest.savingsPct.toFixed(0)}%</div><div class="kpi-sub">Cleaned: ~${fmtInt(latest.cleanedTokens)} tok</div></div>
    `;
    $('#md-windows').innerHTML = latest.windows.map((w) => `
      <tr>
        <td>${esc(w.label)}</td>
        <td>${w.pctUsed.toFixed(2)}%</td>
        <td style="min-width:140px;"><div class="bar-track"><div class="bar-fill" style="width:${Math.max(1, w.pctUsed)}%"></div></div></td>
        <td><span class="badge ${w.fits ? 'badge-ok' : 'badge-critical'}">${w.fits ? 'FITS' : 'OVERFLOW'}</span></td>
      </tr>
    `).join('');
  }
  $('#md-input')?.addEventListener('input', render);
  $('#btn-copy')?.addEventListener('click', () => copyText(JSON.stringify({ gpt4oTokens: latest.gpt4oTokens, claudeTokens: latest.claudeTokens, geminiTokens: latest.geminiTokens, words: latest.words, chars: latest.chars }, null, 2), 'Copied token stats'));
  render();
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
const ROUTER = {
  home: initHome,
  'llm-api-pricing': initLlmPricing,
  'gpu-vram-inference': initGpuVram,
  'us-contractor-rate': initContractorRate,
  'saas-mrr-churn': initSaasProjector,
  'cron-schedule': initCronInspector,
  'env-secret-leak': initEnvScanner,
  'sql-index-advisor': initSqlAdvisor,
  'jwt-decoder': initJwtDecoder,
  'json-to-ts-zod': initJsonToTsZod,
  'har-to-curl-playwright': initHarConverter,
  'regex-debugger': initRegexDebugger,
  'markdown-token-estimator': initMarkdownTokens,
};

document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('main[data-tool]');
  const toolKey = main?.dataset.tool;
  if (toolKey && ROUTER[toolKey]) {
    ROUTER[toolKey]();
  }
});
