/**
 * DevCalc Hub — Pure JavaScript Calculation & Parser Engines (ESM)
 * Zero external dependencies. Runs identically in browsers and Node.js (`node --test`).
 */

// ---------------------------------------------------------------------------
// 1. LLM API Pricing Calculator
// ---------------------------------------------------------------------------
export const LLM_MODELS = [
  { id: 'gpt-4o', name: 'OpenAI GPT-4o', provider: 'OpenAI', inputPer1M: 2.50, cachedInputPer1M: 1.25, outputPer1M: 10.00, contextK: 128 },
  { id: 'gpt-4o-mini', name: 'OpenAI GPT-4o mini', provider: 'OpenAI', inputPer1M: 0.15, cachedInputPer1M: 0.075, outputPer1M: 0.60, contextK: 128 },
  { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', provider: 'Anthropic', inputPer1M: 3.00, cachedInputPer1M: 0.30, outputPer1M: 15.00, contextK: 200 },
  { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', provider: 'Google', inputPer1M: 1.25, cachedInputPer1M: 0.3125, outputPer1M: 10.00, contextK: 1000 },
  { id: 'gemini-2-5-flash', name: 'Gemini 2.5 Flash', provider: 'Google', inputPer1M: 0.15, cachedInputPer1M: 0.0375, outputPer1M: 0.60, contextK: 1000 },
  { id: 'deepseek-v3', name: 'DeepSeek V3', provider: 'DeepSeek', inputPer1M: 0.27, cachedInputPer1M: 0.07, outputPer1M: 1.10, contextK: 64 },
  { id: 'deepseek-r1', name: 'DeepSeek R1', provider: 'DeepSeek', inputPer1M: 0.55, cachedInputPer1M: 0.14, outputPer1M: 2.19, contextK: 64 },
  { id: 'llama-3-3-70b', name: 'Llama 3.3 70B (Hosted)', provider: 'Meta / API', inputPer1M: 0.59, cachedInputPer1M: 0.59, outputPer1M: 0.79, contextK: 128 },
];

export function calcLlmApiPricing({
  modelId = 'claude-3-7-sonnet',
  requestsPerDay = 1000,
  avgInputTokens = 1500,
  avgOutputTokens = 500,
  cacheHitRatePct = 20,
  daysPerMonth = 30,
} = {}) {
  const reqDay = Math.max(0, Number(requestsPerDay) || 0);
  const inTok = Math.max(0, Number(avgInputTokens) || 0);
  const outTok = Math.max(0, Number(avgOutputTokens) || 0);
  const cacheRate = Math.min(100, Math.max(0, Number(cacheHitRatePct) || 0)) / 100;
  const days = Math.max(1, Number(daysPerMonth) || 30);

  const monthlyRequests = reqDay * days;
  const monthlyInputTokens = monthlyRequests * inTok;
  const monthlyOutputTokens = monthlyRequests * outTok;

  const comparison = LLM_MODELS.map((m) => {
    const uncachedInCost = (monthlyInputTokens * (1 - cacheRate) / 1e6) * m.inputPer1M;
    const cachedInCost = (monthlyInputTokens * cacheRate / 1e6) * m.cachedInputPer1M;
    const noCacheInCost = (monthlyInputTokens / 1e6) * m.inputPer1M;
    const outCost = (monthlyOutputTokens / 1e6) * m.outputPer1M;
    const monthlyCost = uncachedInCost + cachedInCost + outCost;
    const cacheSavingsMonthly = Math.max(0, noCacheInCost - (uncachedInCost + cachedInCost));
    const costPerRequest = monthlyRequests > 0 ? monthlyCost / monthlyRequests : 0;
    return {
      ...m,
      costPerRequest,
      dailyCost: monthlyCost / days,
      monthlyCost,
      annualCost: monthlyCost * 12,
      cacheSavingsMonthly,
    };
  }).sort((a, b) => a.monthlyCost - b.monthlyCost);

  const selected = comparison.find((m) => m.id === modelId) || comparison[0];
  return {
    selected,
    cheapest: comparison[0],
    monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    comparison,
  };
}

// ---------------------------------------------------------------------------
// 2. GPU VRAM, KV-Cache & Cloud Rental TCO Calculator
// ---------------------------------------------------------------------------
export const GPU_CATALOG = [
  { id: 'h100-80gb', name: 'NVIDIA H100 80GB SXM', vramGb: 80, hourlyUsd: 2.49 },
  { id: 'a100-80gb', name: 'NVIDIA A100 80GB SXM', vramGb: 80, hourlyUsd: 1.69 },
  { id: 'a100-40gb', name: 'NVIDIA A100 40GB PCIe', vramGb: 40, hourlyUsd: 1.19 },
  { id: 'l40s-48gb', name: 'NVIDIA L40S 48GB', vramGb: 48, hourlyUsd: 0.99 },
  { id: 'rtx-4090-24gb', name: 'NVIDIA RTX 4090 24GB', vramGb: 24, hourlyUsd: 0.44 },
];

const QUANT_BYTES = {
  fp16: 2.0,
  int8: 1.05,
  int4: 0.58,
};

export function calcGpuVramAndTco({
  paramsBillions = 70,
  quant = 'int4',
  contextLength = 8192,
  batchSize = 4,
  gpuId = 'a100-80gb',
  hoursPerDay = 24,
  daysPerMonth = 30,
  gqaRatio = 0.25,
} = {}) {
  const paramsB = Math.max(0.5, Number(paramsBillions) || 7);
  const bytesPerParam = QUANT_BYTES[quant] ?? QUANT_BYTES.fp16;
  const ctx = Math.max(256, Number(contextLength) || 4096);
  const batch = Math.max(1, Number(batchSize) || 1);
  const hrs = Math.min(24, Math.max(1, Number(hoursPerDay) || 24));
  const days = Math.max(1, Number(daysPerMonth) || 30);
  const gqa = Math.min(1, Math.max(0.125, Number(gqaRatio) || 0.25));

  // Estimate layers & hidden dim smoothly from parameter count (matches Llama 8B/70B/405B)
  const estLayers = Math.round(Math.max(16, Math.min(126, 18 * Math.pow(paramsB, 0.35))));
  const estHidden = Math.round(Math.max(2048, Math.min(16384, 2048 * Math.pow(paramsB / 7, 0.38))));

  // Weights in GiB (1B params * bytesPerParam * 1e9 / 1024^3)
  const weightsGb = (paramsB * 1e9 * bytesPerParam) / (1024 ** 3);
  // KV cache in GiB: 2 (K & V) * layers * hidden * gqa * context * batch * 2 bytes (FP16 KV)
  const kvCacheGb = (2 * estLayers * estHidden * gqa * ctx * batch * 2) / (1024 ** 3);
  // Runtime / CUDA activations overhead (~12% + 1.2 GiB base)
  const overheadGb = 1.2 + (weightsGb + kvCacheGb) * 0.12;
  const totalVramGb = weightsGb + kvCacheGb + overheadGb;

  const comparison = GPU_CATALOG.map((g) => {
    const gpusRequired = Math.max(1, Math.ceil(totalVramGb / (g.vramGb * 0.92)));
    const totalClusterVramGb = gpusRequired * g.vramGb;
    const utilizationPct = Math.min(100, (totalVramGb / totalClusterVramGb) * 100);
    const hourlyCost = gpusRequired * g.hourlyUsd;
    const monthlyCost = hourlyCost * hrs * days;
    return {
      ...g,
      gpusRequired,
      totalClusterVramGb,
      utilizationPct,
      hourlyCost,
      monthlyCost,
      annualCost: monthlyCost * 12,
    };
  }).sort((a, b) => a.monthlyCost - b.monthlyCost);

  const selected = comparison.find((g) => g.id === gpuId) || comparison[0];

  return {
    paramsBillions: paramsB,
    quant,
    estLayers,
    estHidden,
    weightsGb,
    kvCacheGb,
    overheadGb,
    totalVramGb,
    selected,
    cheapest: comparison[0],
    comparison,
  };
}

// ---------------------------------------------------------------------------
// 3. US 1099 / Global Freelance Contractor Rate & Tax Estimator
// ---------------------------------------------------------------------------
export function calcUsContractorRate({
  targetNetAnnual = 120000,
  billableHoursPerWeek = 30,
  weeksOffPerYear = 4,
  annualExpenses = 12000,
  contractorType = 'us-1099', // 'us-1099' | 'foreign-w8ben'
  federalTaxRatePct = 22,
  stateTaxRatePct = 5,
} = {}) {
  const targetNet = Math.max(1000, Number(targetNetAnnual) || 100000);
  const hrsWk = Math.max(1, Math.min(80, Number(billableHoursPerWeek) || 30));
  const wksOff = Math.max(0, Math.min(48, Number(weeksOffPerYear) || 4));
  const expenses = Math.max(0, Number(annualExpenses) || 0);
  const fedRate = Math.max(0, Math.min(50, Number(federalTaxRatePct) || 0)) / 100;
  const stateRate = Math.max(0, Math.min(20, Number(stateTaxRatePct) || 0)) / 100;

  const billableHoursPerYear = hrsWk * (52 - wksOff);
  const ssWageBase = 176100;

  function computeNetFromGross(gross) {
    const netProfit = Math.max(0, gross - expenses);
    if (contractorType === 'foreign-w8ben') {
      // Non-US contractor performing services outside US: 0% US SE tax & 0% US withholding
      const homeTax = netProfit * (fedRate + stateRate);
      return {
        netProfit,
        seTax: 0,
        incomeTax: homeTax,
        usWithholding: 0,
        netTakeHome: netProfit - homeTax,
      };
    }
    // US 1099 Self-Employment Tax
    const seTaxable = netProfit * 0.9235;
    const ssTax = Math.min(seTaxable, ssWageBase) * 0.124;
    const medicareTax = seTaxable * 0.029;
    const seTax = ssTax + medicareTax;
    const halfSeDeduction = seTax * 0.5;
    const taxableIncome = Math.max(0, netProfit - halfSeDeduction);
    const incomeTax = taxableIncome * (fedRate + stateRate);
    return {
      netProfit,
      seTax,
      incomeTax,
      usWithholding: 0,
      netTakeHome: netProfit - seTax - incomeTax,
    };
  }

  // Binary search gross revenue needed to achieve targetNet
  let lo = targetNet + expenses;
  let hi = (targetNet + expenses) * 3.5;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (computeNetFromGross(mid).netTakeHome < targetNet) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const grossAnnualRevenue = hi;
  const breakdown = computeNetFromGross(grossAnnualRevenue);
  const totalTax = breakdown.seTax + breakdown.incomeTax;
  const effectiveTaxRatePct = breakdown.netProfit > 0 ? (totalTax / breakdown.netProfit) * 100 : 0;
  const minHourlyRate = grossAnnualRevenue / billableHoursPerYear;
  const recommendedHourlyRate = minHourlyRate * 1.15;

  return {
    contractorType,
    billableHoursPerYear,
    grossAnnualRevenue,
    annualExpenses: expenses,
    netProfit: breakdown.netProfit,
    seTaxAnnual: breakdown.seTax,
    incomeTaxAnnual: breakdown.incomeTax,
    totalTaxAnnual: totalTax,
    effectiveTaxRatePct,
    netTakeHome: breakdown.netTakeHome,
    minHourlyRate,
    recommendedHourlyRate,
    dayRate: recommendedHourlyRate * 8,
    monthlyRetainer: grossAnnualRevenue / 12,
  };
}

// ---------------------------------------------------------------------------
// 4. SaaS MRR, Churn, LTV:CAC & 24-Month Runway Projector
// ---------------------------------------------------------------------------
export function projectSaasMrr({
  startingMrr = 5000,
  newMrrPerMonth = 1500,
  monthlyChurnPct = 4,
  monthlyExpansionPct = 1.5,
  grossMarginPct = 82,
  cac = 350,
  arpu = 49,
  cashOnHand = 60000,
  monthlyBurn = 8500,
  months = 24,
} = {}) {
  let mrr = Math.max(0, Number(startingMrr) || 0);
  const newMrr = Math.max(0, Number(newMrrPerMonth) || 0);
  const churn = Math.max(0, Math.min(50, Number(monthlyChurnPct) || 0)) / 100;
  const expansion = Math.max(0, Math.min(50, Number(monthlyExpansionPct) || 0)) / 100;
  const margin = Math.max(1, Math.min(100, Number(grossMarginPct) || 80)) / 100;
  const cacVal = Math.max(0, Number(cac) || 0);
  const arpuVal = Math.max(1, Number(arpu) || 1);
  let cash = Math.max(0, Number(cashOnHand) || 0);
  const burn = Math.max(0, Number(monthlyBurn) || 0);
  const horizon = Math.max(1, Math.min(60, Math.round(Number(months) || 24)));

  const timeline = [];
  let runwayMonths = null;
  let breakEvenMonth = null;

  for (let m = 1; m <= horizon; m++) {
    const startMrr = mrr;
    const churnedMrr = startMrr * churn;
    const expansionMrr = startMrr * expansion;
    mrr = Math.max(0, startMrr - churnedMrr + expansionMrr + newMrr);
    const grossProfit = mrr * margin;
    const netCashFlow = grossProfit - burn;
    cash += netCashFlow;
    if (breakEvenMonth === null && netCashFlow >= 0) {
      breakEvenMonth = m;
    }
    if (runwayMonths === null && cash <= 0) {
      runwayMonths = m;
    }
    timeline.push({
      month: m,
      startMrr,
      churnedMrr,
      expansionMrr,
      newMrr,
      endingMrr: mrr,
      arr: mrr * 12,
      netCashFlow,
      endingCash: cash,
    });
  }

  const ltv = churn > 0 ? (arpuVal * margin) / churn : arpuVal * margin * 60;
  const ltvCacRatio = cacVal > 0 ? ltv / cacVal : Infinity;
  const cacPaybackMonths = arpuVal * margin > 0 ? cacVal / (arpuVal * margin) : 0;
  const netDollarRetentionPct = (1 - churn + expansion) * 100;
  const month12 = timeline[Math.min(11, timeline.length - 1)];
  const monthEnd = timeline[timeline.length - 1];

  return {
    timeline,
    month12Mrr: month12.endingMrr,
    monthEndMrr: monthEnd.endingMrr,
    monthEndArr: monthEnd.arr,
    endingCash: monthEnd.endingCash,
    ltv,
    ltvCacRatio,
    cacPaybackMonths,
    netDollarRetentionPct,
    runwayMonths, // null means cash stayed positive across full horizon
    breakEvenMonth,
  };
}

// ---------------------------------------------------------------------------
// 5. Cron Expression Humanizer & Next 10 UTC/Local Run Predictor
// ---------------------------------------------------------------------------
const CRON_PRESETS = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DOW_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parseCronField(raw, min, max, names = null, isDow = false) {
  let field = raw.trim().toUpperCase();
  if (!field) throw new Error('Empty cron field');
  if (names) {
    names.forEach((n, idx) => {
      const val = isDow ? idx : idx + 1;
      field = field.replace(new RegExp(`\\b${n}\\b`, 'g'), String(val));
    });
  }
  const values = new Set();
  const parts = field.split(',');
  for (const part of parts) {
    const [rangePart, stepPart] = part.split('/');
    const step = stepPart !== undefined ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid step "${stepPart}" in "${raw}"`);
    }
    let start, end;
    if (rangePart === '*') {
      start = min;
      end = max;
    } else if (rangePart.includes('-')) {
      const [s, e] = rangePart.split('-').map(Number);
      if (!Number.isInteger(s) || !Number.isInteger(e)) {
        throw new Error(`Invalid range "${rangePart}" in "${raw}"`);
      }
      start = s;
      end = e;
    } else {
      const n = Number(rangePart);
      if (!Number.isInteger(n)) {
        throw new Error(`Invalid value "${rangePart}" in "${raw}"`);
      }
      start = n;
      end = stepPart !== undefined ? max : n;
    }
    if (isDow) {
      if (start === 7) start = 0;
      if (end === 7) end = 6;
    }
    if (start < min || end > max || start > end) {
      throw new Error(`Out of bounds (${min}-${max}) in "${raw}"`);
    }
    for (let v = start; v <= end; v += step) {
      values.add(v);
    }
  }
  return Array.from(values).sort((a, b) => a - b);
}

function humanizeCronParts(parts) {
  const [minF, hrF, domF, monF, dowF] = parts;
  const phrases = [];

  if (minF === '*' && hrF === '*') {
    phrases.push('Every minute');
  } else if (minF.startsWith('*/') && hrF === '*') {
    phrases.push(`Every ${minF.slice(2)} minutes`);
  } else if (hrF.startsWith('*/') && /^\d+$/.test(minF)) {
    phrases.push(`At minute ${minF.padStart(2, '0')}, every ${hrF.slice(2)} hours`);
  } else if (/^\d+$/.test(minF) && /^\d+$/.test(hrF)) {
    const h = Number(hrF);
    const m = Number(minF);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    phrases.push(`At ${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm} UTC`);
  } else if (hrF === '*') {
    phrases.push(`At minute ${minF} of every hour`);
  } else {
    phrases.push(`At minute ${minF}, hour ${hrF} UTC`);
  }

  if (domF !== '*') {
    phrases.push(`on day ${domF} of the month`);
  }
  if (monF !== '*') {
    const mNum = Number(monF);
    phrases.push(Number.isInteger(mNum) && MONTH_FULL[mNum - 1] ? `in ${MONTH_FULL[mNum - 1]}` : `in month ${monF}`);
  }
  if (dowF !== '*') {
    const norm = dowF.toUpperCase();
    if (norm === '1-5' || norm === 'MON-FRI') {
      phrases.push('Monday through Friday');
    } else if (norm === '0,6' || norm === '6,0' || norm === 'SAT,SUN') {
      phrases.push('on weekends');
    } else if (/^[0-7]$/.test(norm)) {
      phrases.push(`on ${DOW_FULL[Number(norm) % 7]}`);
    } else {
      phrases.push(`on weekday ${dowF}`);
    }
  }
  return phrases.join(', ');
}

export function inspectCronExpression(expr, { count = 10, fromDate = new Date() } = {}) {
  const trimmed = String(expr || '').trim();
  const normalized = CRON_PRESETS[trimmed.toLowerCase()] || trimmed;
  const parts = normalized.split(/\s+/);
  if (parts.length !== 5) {
    return {
      valid: false,
      error: `Expected 5 space-separated fields (minute hour day-of-month month day-of-week), got ${parts.length}.`,
      runs: [],
    };
  }
  try {
    const minutes = new Set(parseCronField(parts[0], 0, 59));
    const hours = new Set(parseCronField(parts[1], 0, 23));
    const doms = new Set(parseCronField(parts[2], 1, 31));
    const months = new Set(parseCronField(parts[3], 1, 12, MONTH_NAMES, false));
    const dows = new Set(parseCronField(parts[4], 0, 6, DOW_NAMES, true));
    const domStar = parts[2] === '*';
    const dowStar = parts[4] === '*';

    const runs = [];
    const cursor = new Date(fromDate.getTime());
    cursor.setUTCSeconds(0, 0);
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);

    const maxIterations = 525960 * 2; // up to 2 years of minutes
    for (let i = 0; i < maxIterations && runs.length < count; i++) {
      const mon = cursor.getUTCMonth() + 1;
      if (!months.has(mon)) {
        cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
        cursor.setUTCHours(0, 0, 0, 0);
        continue;
      }
      const domMatch = doms.has(cursor.getUTCDate());
      const dowMatch = dows.has(cursor.getUTCDay());
      const dayOk = (!domStar && !dowStar) ? (domMatch || dowMatch) : (domMatch && dowMatch);
      if (!dayOk) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        cursor.setUTCHours(0, 0, 0, 0);
        continue;
      }
      if (!hours.has(cursor.getUTCHours())) {
        cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
        continue;
      }
      if (minutes.has(cursor.getUTCMinutes())) {
        runs.push({
          utcIso: cursor.toISOString(),
          epochMs: cursor.getTime(),
        });
      }
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
    }

    return {
      valid: true,
      normalized,
      human: humanizeCronParts(parts),
      fields: {
        minute: parts[0],
        hour: parts[1],
        dayOfMonth: parts[2],
        month: parts[3],
        dayOfWeek: parts[4],
      },
      runs,
    };
  } catch (err) {
    return {
      valid: false,
      error: err.message,
      runs: [],
    };
  }
}

// ---------------------------------------------------------------------------
// 6. Local .env Secret Leak Scanner & .env.example Redactor
// ---------------------------------------------------------------------------
const SECRET_RULES = [
  { id: 'openai', label: 'OpenAI API Key', severity: 'CRITICAL', regex: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/ },
  { id: 'anthropic', label: 'Anthropic API Key', severity: 'CRITICAL', regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { id: 'aws-akid', label: 'AWS Access Key ID', severity: 'CRITICAL', regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'stripe-live', label: 'Stripe Secret/Restricted Key', severity: 'CRITICAL', regex: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,}\b/ },
  { id: 'github-pat', label: 'GitHub Personal Access Token', severity: 'CRITICAL', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { id: 'slack', label: 'Slack Token', severity: 'HIGH', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { id: 'google-api', label: 'Google API Key', severity: 'HIGH', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'private-key', label: 'Private Key Material', severity: 'CRITICAL', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { id: 'db-url-pass', label: 'Database URL with Password', severity: 'CRITICAL', regex: /\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s/]+:[^@\s/]+@[^\s]+/i },
  { id: 'jwt', label: 'JSON Web Token (JWT)', severity: 'MEDIUM', regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/ },
];

const SENSITIVE_KEY_RE = /(SECRET|TOKEN|PASSWORD|PASSWD|PWD|API_KEY|APIKEY|PRIVATE_KEY|ACCESS_KEY|AUTH|CREDENTIAL|SIGNING)/i;
const PLACEHOLDER_RE = /^(?:<[^>]+>|your[_-].*|changeme|replace[_-].*|example|xxx+|todo|\$\{.*\}|)$/i;

function maskValue(val) {
  if (!val) return '';
  if (val.length <= 8) return '****';
  return `${val.slice(0, 4)}...${val.slice(-4)}`;
}

export function scanEnvSecrets(envText = '') {
  const lines = String(envText).split(/\r?\n/);
  const findings = [];
  const exampleLines = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      exampleLines.push(line);
      return;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) {
      exampleLines.push(line);
      return;
    }
    const key = line.slice(0, eqIdx).trim();
    const rawVal = line.slice(eqIdx + 1).trim();
    const unquoted = rawVal.replace(/^['"]|['"]$/g, '');

    let matchedRule = null;
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(unquoted)) {
        matchedRule = rule;
        break;
      }
    }

    const isPlaceholder = PLACEHOLDER_RE.test(unquoted);
    if (matchedRule) {
      findings.push({
        line: lineNum,
        key,
        severity: matchedRule.severity,
        rule: matchedRule.label,
        preview: maskValue(unquoted),
      });
      exampleLines.push(`${key}=<REPLACE_WITH_${key.replace(/[^A-Z0-9_]/gi, '_').toUpperCase()}>`);
    } else if (SENSITIVE_KEY_RE.test(key) && !isPlaceholder && unquoted.length >= 8) {
      findings.push({
        line: lineNum,
        key,
        severity: 'HIGH',
        rule: 'Sensitive Key Name with Hardcoded Value',
        preview: maskValue(unquoted),
      });
      exampleLines.push(`${key}=<REPLACE_WITH_${key.replace(/[^A-Z0-9_]/gi, '_').toUpperCase()}>`);
    } else {
      exampleLines.push(line);
    }
  });

  const severityWeights = { CRITICAL: 35, HIGH: 20, MEDIUM: 10, LOW: 5 };
  const riskScore = Math.min(100, findings.reduce((sum, f) => sum + (severityWeights[f.severity] || 5), 0));
  const counts = {
    critical: findings.filter((f) => f.severity === 'CRITICAL').length,
    high: findings.filter((f) => f.severity === 'HIGH').length,
    medium: findings.filter((f) => f.severity === 'MEDIUM').length,
  };

  return {
    totalLines: lines.length,
    findings,
    counts,
    riskScore,
    envExample: exampleLines.join('\n'),
  };
}

// ---------------------------------------------------------------------------
// 7. SQL Anti-Pattern & ESR Composite Index Advisor
// ---------------------------------------------------------------------------
export function analyzeSqlAndAdviseIndexes(sqlText = '') {
  const sql = String(sqlText || '').trim();
  const issues = [];
  const recommendations = [];

  if (!sql) {
    return { table: null, issues, esrColumns: { equality: [], sort: [], range: [] }, recommendations };
  }

  const fromMatch = sql.match(/\bFROM\s+[`"\[]?([a-zA-Z_][\w.]*)[`"\]]?/i);
  const table = fromMatch ? fromMatch[1] : 'your_table';

  if (/\bSELECT\s+\*/i.test(sql)) {
    issues.push({
      severity: 'MEDIUM',
      code: 'SELECT_STAR',
      title: 'Avoid SELECT * in production queries',
      detail: 'Selecting all columns prevents index-only (covering) scans and increases network & memory overhead.',
    });
  }

  if (/\bLIKE\s+['"]%/i.test(sql)) {
    issues.push({
      severity: 'HIGH',
      code: 'LEADING_WILDCARD',
      title: 'Leading wildcard in LIKE clause',
      detail: "LIKE '%term' cannot use a standard B-Tree index. Consider PostgreSQL pg_trgm GIN index or full-text search.",
    });
  }

  const funcInWhere = sql.match(/\bWHERE\b[\s\S]*?\b(LOWER|UPPER|DATE|YEAR|MONTH|COALESCE|CAST|SUBSTR|TRIM)\s*\(\s*([a-zA-Z_][\w.]*)/i);
  if (funcInWhere) {
    issues.push({
      severity: 'HIGH',
      code: 'NON_SARGABLE_FUNCTION',
      title: `Non-SARGable function ${funcInWhere[1].toUpperCase()}(${funcInWhere[2]}) in WHERE`,
      detail: 'Wrapping a column in a function disables standard B-Tree indexes. Rewrite as a range predicate or add an expression index.',
    });
  }

  if (/\bNOT\s+IN\s*\(/i.test(sql)) {
    issues.push({
      severity: 'MEDIUM',
      code: 'NOT_IN_SUBQUERY',
      title: 'NOT IN can behave unexpectedly with NULLs',
      detail: 'Prefer NOT EXISTS or LEFT JOIN ... IS NULL for safer NULL semantics and better anti-join optimization.',
    });
  }

  const offsetMatch = sql.match(/\bOFFSET\s+(\d+)/i);
  if (offsetMatch && Number(offsetMatch[1]) >= 1000) {
    issues.push({
      severity: 'HIGH',
      code: 'DEEP_OFFSET',
      title: `Deep OFFSET pagination (OFFSET ${offsetMatch[1]})`,
      detail: 'Large OFFSET forces the database to scan and discard thousands of rows. Switch to keyset (cursor) pagination.',
    });
  }

  if (/\bWHERE\b[\s\S]*?\bOR\b/i.test(sql)) {
    issues.push({
      severity: 'MEDIUM',
      code: 'WHERE_OR',
      title: 'OR condition in WHERE clause',
      detail: 'OR across different columns often forces bitmap index scans or sequential scans. Consider UNION ALL if selective.',
    });
  }

  // Extract WHERE and ORDER BY slices for ESR rule (Equality -> Sort -> Range)
  const whereMatch = sql.match(/\bWHERE\b([\s\S]*?)(?:\bGROUP\s+BY\b|\bORDER\s+BY\b|\bLIMIT\b|\bOFFSET\b|;|$)/i);
  const orderMatch = sql.match(/\bORDER\s+BY\b([\s\S]*?)(?:\bLIMIT\b|\bOFFSET\b|;|$)/i);

  const equality = [];
  const range = [];
  const sort = [];

  const stripAlias = (col) => col.includes('.') ? col.split('.').pop() : col;
  const pushUnique = (arr, col) => {
    const clean = stripAlias(col).replace(/[`"\[\]]/g, '');
    if (clean && !arr.includes(clean)) arr.push(clean);
  };

  if (whereMatch) {
    const w = whereMatch[1];
    // Equality: col = ? or col IN (...)
    for (const m of w.matchAll(/\b([a-zA-Z_][\w.]*)\s*(?:=(?!=)|\bIN\s*\()/gi)) {
      const col = m[1];
      if (!/^(AND|OR|NOT|WHERE|TRUE|FALSE|NULL)$/i.test(col)) {
        pushUnique(equality, col);
      }
    }
    // Range: col > / >= / < / <= / BETWEEN
    for (const m of w.matchAll(/\b([a-zA-Z_][\w.]*)\s*(?:>=|<=|>|<|\bBETWEEN\b)/gi)) {
      const col = m[1];
      if (!/^(AND|OR|NOT|WHERE)$/i.test(col)) {
        pushUnique(range, col);
      }
    }
  }

  if (orderMatch) {
    const o = orderMatch[1];
    for (const part of o.split(',')) {
      const m = part.trim().match(/^([a-zA-Z_][\w.]*)(?:\s+(ASC|DESC))?/i);
      if (m) {
        pushUnique(sort, m[1]);
      }
    }
  }

  // Compose ESR ordered list (deduped)
  const ordered = [];
  for (const c of [...equality, ...sort, ...range]) {
    if (!ordered.includes(c)) ordered.push(c);
  }

  if (ordered.length > 0) {
    const idxName = `idx_${table.replace(/\W+/g, '_')}_${ordered.join('_')}`.slice(0, 63);
    const colsSql = ordered.join(', ');
    recommendations.push({
      engine: 'PostgreSQL',
      indexName: idxName,
      columns: ordered,
      ddl: `CREATE INDEX CONCURRENTLY ${idxName} ON ${table} (${colsSql});`,
      rationale: `ESR order: Equality [${equality.join(', ') || 'none'}] → Sort [${sort.join(', ') || 'none'}] → Range [${range.join(', ') || 'none'}].`,
    });
    recommendations.push({
      engine: 'MySQL / MariaDB',
      indexName: idxName,
      columns: ordered,
      ddl: `CREATE INDEX ${idxName} ON ${table} (${colsSql});`,
      rationale: 'Composite B-Tree index following Equality-Sort-Range column ordering.',
    });
  }

  return {
    table,
    issues,
    esrColumns: { equality, sort, range },
    recommendations,
  };
}

// ---------------------------------------------------------------------------
// 8. Offline JWT Decoder, Claims Inspector & Expiration Checker
// ---------------------------------------------------------------------------
function base64UrlDecodeToString(segment) {
  let b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function decodeJwtToken(token = '', nowSec = Math.floor(Date.now() / 1000)) {
  const cleaned = String(token || '').trim().replace(/^Bearer\s+/i, '');
  const parts = cleaned.split('.');
  if (parts.length !== 3) {
    return {
      valid: false,
      error: `JWT must have 3 dot-separated parts (header.payload.signature); found ${parts.length}.`,
    };
  }
  try {
    const header = JSON.parse(base64UrlDecodeToString(parts[0]));
    const payload = JSON.parse(base64UrlDecodeToString(parts[1]));
    const warnings = [];

    if (!header.alg || String(header.alg).toLowerCase() === 'none') {
      warnings.push('CRITICAL: Algorithm is "none" or missing — unsigned tokens must never be trusted.');
    }
    if (!parts[2]) {
      warnings.push('HIGH: Signature segment is empty.');
    }

    let status = 'NO_EXPIRY';
    let secondsRemaining = null;
    if (typeof payload.exp === 'number') {
      secondsRemaining = payload.exp - nowSec;
      if (secondsRemaining <= 0) {
        status = 'EXPIRED';
      } else if (typeof payload.nbf === 'number' && payload.nbf > nowSec) {
        status = 'NOT_YET_VALID';
      } else {
        status = 'VALID';
      }
      if (typeof payload.iat === 'number' && payload.exp - payload.iat > 86400 * 30) {
        warnings.push('MEDIUM: Token lifetime exceeds 30 days. Consider shorter-lived access tokens with refresh rotation.');
      }
    } else {
      warnings.push('MEDIUM: No "exp" (expiration) claim present.');
    }

    const timestamps = {};
    for (const k of ['iat', 'exp', 'nbf']) {
      if (typeof payload[k] === 'number') {
        timestamps[k] = new Date(payload[k] * 1000).toISOString();
      }
    }

    return {
      valid: true,
      header,
      payload,
      signature: parts[2],
      status,
      secondsRemaining,
      timestamps,
      warnings,
    };
  } catch (err) {
    return {
      valid: false,
      error: `Failed to decode JWT: ${err.message}`,
    };
  }
}

// ---------------------------------------------------------------------------
// 9. JSON to TypeScript Interface & Zod Schema Generator
// ---------------------------------------------------------------------------
function toPascalCase(str) {
  const cleaned = String(str || 'Root')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `Type${cleaned}`;
}

function isValidIdent(key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);
}

export function jsonToTypeScriptAndZod(jsonText = '', rootName = 'RootResponse') {
  let parsed;
  try {
    parsed = JSON.parse(String(jsonText || ''));
  } catch (err) {
    return { valid: false, error: `Invalid JSON: ${err.message}`, typescript: '', zod: '' };
  }

  const root = toPascalCase(rootName || 'RootResponse');
  const tsBlocks = [];
  const zodBlocks = [];
  const usedNames = new Set();

  function allocName(base) {
    let candidate = toPascalCase(base);
    let i = 2;
    while (usedNames.has(candidate)) {
      candidate = `${toPascalCase(base)}${i++}`;
    }
    usedNames.add(candidate);
    return candidate;
  }

  function inferStringZod(val) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) return 'z.string().datetime()';
    if (/^https?:\/\/\S+$/i.test(val)) return 'z.string().url()';
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'z.string().email()';
    return 'z.string()';
  }

  function inferValue(val, nameHint) {
    if (val === null) return { ts: 'null', zod: 'z.null()' };
    if (typeof val === 'string') return { ts: 'string', zod: inferStringZod(val) };
    if (typeof val === 'number') return { ts: 'number', zod: Number.isInteger(val) ? 'z.number().int()' : 'z.number()' };
    if (typeof val === 'boolean') return { ts: 'boolean', zod: 'z.boolean()' };

    if (Array.isArray(val)) {
      if (val.length === 0) return { ts: 'unknown[]', zod: 'z.array(z.unknown())' };
      const allObjects = val.every((item) => item && typeof item === 'object' && !Array.isArray(item));
      if (allObjects) {
        const merged = {};
        const keyCounts = {};
        for (const obj of val) {
          for (const [k, v] of Object.entries(obj)) {
            keyCounts[k] = (keyCounts[k] || 0) + 1;
            if (!(k in merged) || merged[k] === null) merged[k] = v;
          }
        }
        const optionalKeys = new Set(Object.keys(keyCounts).filter((k) => keyCounts[k] < val.length));
        const itemName = allocName(`${nameHint}Item`);
        emitObject(merged, itemName, optionalKeys);
        return { ts: `${itemName}[]`, zod: `z.array(${itemName}Schema)` };
      }
      const itemTypes = val.map((item) => inferValue(item, `${nameHint}Item`));
      const uniqueTs = [...new Set(itemTypes.map((t) => t.ts))];
      const uniqueZod = [...new Set(itemTypes.map((t) => t.zod))];
      const tsEl = uniqueTs.length === 1 ? uniqueTs[0] : `(${uniqueTs.join(' | ')})`;
      const zodEl = uniqueZod.length === 1 ? uniqueZod[0] : `z.union([${uniqueZod.join(', ')}])`;
      return { ts: `${tsEl}[]`, zod: `z.array(${zodEl})` };
    }

    if (typeof val === 'object') {
      const objName = allocName(nameHint);
      emitObject(val, objName, new Set());
      return { ts: objName, zod: `${objName}Schema` };
    }
    return { ts: 'unknown', zod: 'z.unknown()' };
  }

  function emitObject(obj, name, optionalKeys) {
    const tsLines = [`export interface ${name} {`];
    const zodLines = [`export const ${name}Schema = z.object({`];

    for (const [k, v] of Object.entries(obj)) {
      const propKey = isValidIdent(k) ? k : JSON.stringify(k);
      const isOpt = optionalKeys.has(k);
      const inferred = inferValue(v, k);
      tsLines.push(`  ${propKey}${isOpt ? '?' : ''}: ${inferred.ts};`);
      zodLines.push(`  ${propKey}: ${inferred.zod}${isOpt ? '.optional()' : ''},`);
    }

    tsLines.push('}');
    zodLines.push('});');
    tsBlocks.push(tsLines.join('\n'));
    zodBlocks.push(zodLines.join('\n'));
  }

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const rootAllocated = allocName(root);
    emitObject(parsed, rootAllocated, new Set());
    return {
      valid: true,
      rootName: rootAllocated,
      typescript: tsBlocks.join('\n\n'),
      zod: `import { z } from "zod";\n\n${zodBlocks.join('\n\n')}\n\nexport type ${rootAllocated} = z.infer<typeof ${rootAllocated}Schema>;`,
    };
  }

  const rootInf = inferValue(parsed, root);
  return {
    valid: true,
    rootName: root,
    typescript: [...tsBlocks, `export type ${root} = ${rootInf.ts};`].join('\n\n'),
    zod: `import { z } from "zod";\n\n${[...zodBlocks, `export const ${root}Schema = ${rootInf.zod};`].join('\n\n')}`,
  };
}

// ---------------------------------------------------------------------------
// 10. HAR / Fetch to cURL & Playwright Snippet Converter
// ---------------------------------------------------------------------------
const STATIC_ASSET_EXT_RE = /\.(?:png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot|css|map)(?:\?|$)/i;
const SKIP_HEADERS = new Set(['content-length', 'host', 'connection', 'accept-encoding', ':authority', ':method', ':path', ':scheme']);

function shellEscapeSingle(str) {
  return `'${String(str).replace(/'/g, `'\\''`)}'`;
}

function buildCurl(req) {
  const lines = [`curl -X ${req.method} ${shellEscapeSingle(req.url)}`];
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (SKIP_HEADERS.has(k.toLowerCase())) continue;
    lines.push(`  -H ${shellEscapeSingle(`${k}: ${v}`)}`);
  }
  if (req.body) {
    lines.push(`  --data-raw ${shellEscapeSingle(req.body)}`);
  }
  return lines.join(' \\\n');
}

function buildPlaywright(requests) {
  const lines = [
    `import { test, expect } from '@playwright/test';`,
    '',
    `test('replayed API flow', async ({ request }) => {`,
  ];
  requests.forEach((req, idx) => {
    const varName = requests.length === 1 ? 'response' : `response${idx + 1}`;
    const opts = { method: req.method };
    const cleanHeaders = {};
    for (const [k, v] of Object.entries(req.headers || {})) {
      if (!SKIP_HEADERS.has(k.toLowerCase())) cleanHeaders[k] = v;
    }
    if (Object.keys(cleanHeaders).length > 0) opts.headers = cleanHeaders;
    if (req.body) {
      try {
        opts.data = JSON.parse(req.body);
      } catch {
        opts.data = req.body;
      }
    }
    lines.push(`  const ${varName} = await request.fetch(${JSON.stringify(req.url)}, ${JSON.stringify(opts, null, 2).replace(/\n/g, '\n  ')});`);
    lines.push(`  expect(${varName}.status()).toBe(${req.expectedStatus || 200});`);
    if (idx < requests.length - 1) lines.push('');
  });
  lines.push('});');
  return lines.join('\n');
}

export function convertHarOrFetch(inputText = '', { ignoreStaticAssets = true } = {}) {
  const text = String(inputText || '').trim();
  if (!text) return { valid: false, error: 'Paste HAR JSON or a browser fetch(...) snippet.', requests: [], curl: '', playwright: '' };

  // Try HAR JSON first
  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const data = JSON.parse(text);
      const entries = data?.log?.entries || (Array.isArray(data) ? data : data.request ? [data] : null);
      if (!entries || !Array.isArray(entries)) {
        return { valid: false, error: 'JSON is not a valid HAR file (expected log.entries array).' };
      }
      const requests = [];
      for (const entry of entries) {
        const r = entry.request || entry;
        if (!r?.url) continue;
        if (ignoreStaticAssets && STATIC_ASSET_EXT_RE.test(r.url)) continue;
        const headers = {};
        if (Array.isArray(r.headers)) {
          for (const h of r.headers) {
            if (h?.name) headers[h.name] = h.value ?? '';
          }
        } else if (r.headers && typeof r.headers === 'object') {
          Object.assign(headers, r.headers);
        }
        requests.push({
          method: (r.method || 'GET').toUpperCase(),
          url: r.url,
          headers,
          body: r.postData?.text || r.body || '',
          expectedStatus: entry.response?.status || 200,
        });
      }
      if (requests.length === 0) {
        return { valid: false, error: 'No matching API requests found (try disabling static asset filter).' };
      }
      return {
        valid: true,
        sourceType: 'har',
        requests,
        curl: requests.map(buildCurl).join('\n\n'),
        playwright: buildPlaywright(requests),
      };
    } catch (err) {
      return { valid: false, error: `Invalid HAR JSON: ${err.message}` };
    }
  }

  // Try fetch("url", { ... })
  const fetchMatch = text.match(/fetch\s*\(\s*(['"`])([^'"`]+)\1(?:\s*,\s*(\{[\s\S]*\}))?\s*\)/);
  if (fetchMatch) {
    const url = fetchMatch[2];
    let opts = {};
    if (fetchMatch[3]) {
      try {
        opts = JSON.parse(fetchMatch[3]);
      } catch {
        // Lenient key-quoting fallback for JS object literals
        const methodM = fetchMatch[3].match(/method\s*:\s*['"]([A-Za-z]+)['"]/);
        if (methodM) opts.method = methodM[1];
      }
    }
    const req = {
      method: (opts.method || 'GET').toUpperCase(),
      url,
      headers: opts.headers || {},
      body: typeof opts.body === 'string' ? opts.body : opts.body ? JSON.stringify(opts.body) : '',
      expectedStatus: 200,
    };
    return {
      valid: true,
      sourceType: 'fetch',
      requests: [req],
      curl: buildCurl(req),
      playwright: buildPlaywright([req]),
    };
  }

  return { valid: false, error: 'Unrecognized input. Paste HAR JSON or a DevTools fetch(...) call.' };
}

// ---------------------------------------------------------------------------
// 11. Interactive JavaScript Regex Debugger & Pattern Library
// ---------------------------------------------------------------------------
export const REGEX_LIBRARY = [
  { name: 'Semantic Version (SemVer)', pattern: '^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-([0-9A-Za-z.-]+))?$', flags: 'gm', sample: 'v2.4.1\n1.0.0-beta.2\ninvalid.1' },
  { name: 'ISO 8601 Timestamp', pattern: '(\\d{4}-\\d{2}-\\d{2})T(\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?)(Z|[+-]\\d{2}:\\d{2})', flags: 'g', sample: '2026-11-29T04:40:02Z\n2026-05-01T12:00:00+08:00' },
  { name: 'UUID v4', pattern: '\\b[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b', flags: 'gi', sample: 'id=550e8400-e29b-41d4-a716-446655440000' },
  { name: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b', flags: 'g', sample: '192.168.1.10 and 10.0.0.1 (bad: 999.1.1.1)' },
  { name: 'Email Address', pattern: '(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})', flags: 'g', sample: 'Contact dev@example.com or billing@acme.io' },
  { name: 'HTTP/HTTPS URL', pattern: 'https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:/?#[\\]@!$&\'()*+,;=.]+', flags: 'g', sample: 'Docs at https://lichenkris.gumroad.com/l/kit' },
];

const TOKEN_EXPLANATIONS = [
  ['\\d', 'Digit (0-9)'],
  ['\\w', 'Word character (a-z, A-Z, 0-9, _)'],
  ['\\s', 'Whitespace character'],
  ['\\b', 'Word boundary'],
  ['(?<', 'Named capturing group'],
  ['(?:', 'Non-capturing group'],
  ['(?=', 'Positive lookahead'],
  ['(?!', 'Negative lookahead'],
  ['^', 'Start of string/line'],
  ['$', 'End of string/line'],
  ['+', 'One or more quantifier'],
  ['*', 'Zero or more quantifier'],
  ['?', 'Optional / lazy quantifier'],
];

export function debugRegex(pattern = '', flags = 'g', testText = '') {
  if (!pattern) {
    return { valid: true, matches: [], explanations: [], matchCount: 0 };
  }
  const cleanFlags = String(flags || '').replace(/[^dgimsuvy]/g, '');
  let re;
  try {
    re = new RegExp(pattern, cleanFlags);
  } catch (err) {
    return { valid: false, error: err.message, matches: [], explanations: [], matchCount: 0 };
  }

  const matches = [];
  const text = String(testText || '');
  if (cleanFlags.includes('g') || cleanFlags.includes('y')) {
    let m;
    let guard = 0;
    while ((m = re.exec(text)) !== null && guard++ < 500) {
      matches.push({
        match: m[0],
        index: m.index,
        length: m[0].length,
        groups: m.slice(1),
        namedGroups: m.groups ? { ...m.groups } : null,
      });
      if (m[0].length === 0) re.lastIndex++;
    }
  } else {
    const m = re.exec(text);
    if (m) {
      matches.push({
        match: m[0],
        index: m.index,
        length: m[0].length,
        groups: m.slice(1),
        namedGroups: m.groups ? { ...m.groups } : null,
      });
    }
  }

  const explanations = TOKEN_EXPLANATIONS
    .filter(([tok]) => pattern.includes(tok))
    .map(([token, meaning]) => ({ token, meaning }));

  return {
    valid: true,
    pattern,
    flags: cleanFlags,
    matchCount: matches.length,
    matches,
    explanations,
  };
}

// ---------------------------------------------------------------------------
// 12. Prompt / Markdown Token Counter & Context Window Budgeter
// ---------------------------------------------------------------------------
export function estimateMarkdownTokens(text = '') {
  const raw = String(text || '');
  const chars = raw.length;
  const lines = raw ? raw.split(/\r?\n/).length : 0;
  const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
  const codeBlockCount = Math.floor((raw.match(/```/g) || []).length / 2);
  const linkCount = (raw.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;

  // Calibrated heuristic: CJK ~1.5 tok/char, code/punct ~0.4 tok/char, English prose ~1.33 tok/word
  const cjkChars = (raw.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const punctChars = (raw.match(/[{}[\]();:.,<>=/\\|`~!@#$%^&*+-]/g) || []).length;
  const nonCjkChars = Math.max(0, chars - cjkChars);

  const gpt4oTokens = chars === 0 ? 0 : Math.max(1, Math.round(nonCjkChars / 4.0 + cjkChars * 1.45 + punctChars * 0.12));
  const claudeTokens = chars === 0 ? 0 : Math.max(1, Math.round(gpt4oTokens * 1.07));
  const geminiTokens = chars === 0 ? 0 : Math.max(1, Math.round(gpt4oTokens * 0.96));

  // Strip HTML tags & excessive whitespace to show token savings (Page2MCP pitch)
  const cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const cleanedTokens = cleaned.length === 0 ? 0 : Math.max(1, Math.round(cleaned.length / 4.0));
  const savingsPct = gpt4oTokens > 0 ? Math.max(0, ((gpt4oTokens - cleanedTokens) / gpt4oTokens) * 100) : 0;

  const windows = [
    { label: '8K (Legacy)', limit: 8192 },
    { label: '32K (Small)', limit: 32768 },
    { label: '128K (GPT-4o)', limit: 128000 },
    { label: '200K (Claude 3.7)', limit: 200000 },
    { label: '1M (Gemini 2.5)', limit: 1000000 },
  ].map((w) => ({
    ...w,
    pctUsed: Math.min(100, (gpt4oTokens / w.limit) * 100),
    fits: gpt4oTokens <= w.limit,
  }));

  const inputCostEstimates = [
    { model: 'GPT-4o', usd: (gpt4oTokens / 1e6) * 2.50 },
    { model: 'Claude 3.7 Sonnet', usd: (claudeTokens / 1e6) * 3.00 },
    { model: 'Gemini 2.5 Pro', usd: (geminiTokens / 1e6) * 1.25 },
    { model: 'DeepSeek V3', usd: (gpt4oTokens / 1e6) * 0.27 },
  ];

  return {
    chars,
    words,
    lines,
    codeBlockCount,
    linkCount,
    gpt4oTokens,
    claudeTokens,
    geminiTokens,
    cleanedTokens,
    savingsPct,
    windows,
    inputCostEstimates,
  };
}
