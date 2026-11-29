/**
 * Crontab Recipes & Next-Run Simulator Hub — Pure ESM Cron Engine
 * Zero external dependencies. Runs identically in Node.js and modern browsers.
 */

export const CRON_MACROS = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const MONTH_NAMES = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};

const DOW_NAMES = {
  SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
};

const MONTH_LABELS = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DOW_LABELS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

const DOW_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function replaceNamedTokens(token, map) {
  let out = token.toUpperCase();
  for (const [name, num] of Object.entries(map)) {
    out = out.replace(new RegExp(`\\b${name}\\b`, "g"), String(num));
  }
  return out;
}

function parseField(raw, min, max, nameMap = null, isDow = false) {
  const token = nameMap ? replaceNamedTokens(raw.trim(), nameMap) : raw.trim();
  if (!token) {
    throw new Error("Empty cron field");
  }

  const values = new Set();
  const parts = token.split(",");

  for (const part of parts) {
    if (!part) throw new Error(`Invalid empty list item in '${raw}'`);

    const stepSplit = part.split("/");
    if (stepSplit.length > 2) {
      throw new Error(`Invalid step syntax '${part}'`);
    }

    const base = stepSplit[0];
    const step = stepSplit.length === 2 ? Number(stepSplit[1]) : 1;
    if (!Number.isInteger(step) || step < 1) {
      throw new Error(`Invalid step value '${stepSplit[1]}' in '${raw}'`);
    }

    let start;
    let end;
    if (base === "*" || base === "?") {
      start = min;
      end = max;
    } else if (base.includes("-")) {
      const rangeParts = base.split("-");
      if (rangeParts.length !== 2) {
        throw new Error(`Invalid range '${base}' in '${raw}'`);
      }
      start = Number(rangeParts[0]);
      end = Number(rangeParts[1]);
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        throw new Error(`Non-numeric range '${base}' in '${raw}'`);
      }
      if (isDow && end === 7) end = 7;
      if (start < min || start > (isDow ? 7 : max) || end < min || end > (isDow ? 7 : max)) {
        throw new Error(`Range '${base}' out of bounds [${min}-${max}]`);
      }
      if (start > end) {
        throw new Error(`Range start > end in '${base}'`);
      }
    } else {
      const single = Number(base);
      if (!Number.isInteger(single)) {
        throw new Error(`Invalid value '${base}' in '${raw}'`);
      }
      if (single < min || single > (isDow ? 7 : max)) {
        throw new Error(`Value '${single}' out of bounds [${min}-${max}]`);
      }
      start = single;
      end = stepSplit.length === 2 ? max : single;
    }

    for (let v = start; v <= end; v += step) {
      values.add(isDow && v === 7 ? 0 : v);
    }
  }

  return Array.from(values).sort((a, b) => a - b);
}

/**
 * Parse and validate a 5-field POSIX/Vixie cron expression (or @macro).
 */
export function parseCron(expr) {
  if (typeof expr !== "string" || !expr.trim()) {
    return { valid: false, error: "Cron expression cannot be empty." };
  }

  const trimmed = expr.trim();
  const lower = trimmed.toLowerCase();
  const isMacro = Object.prototype.hasOwnProperty.call(CRON_MACROS, lower);
  const normalized = isMacro ? CRON_MACROS[lower] : trimmed.replace(/\s+/g, " ");
  const parts = normalized.split(" ");

  if (parts.length !== 5) {
    return {
      valid: false,
      error: `Expected 5 fields (minute hour day-of-month month day-of-week), got ${parts.length}. Use the Quartz Converter for 6/7-field expressions.`,
    };
  }

  try {
    const [minRaw, hourRaw, domRaw, monRaw, dowRaw] = parts;
    const minute = parseField(minRaw, 0, 59);
    const hour = parseField(hourRaw, 0, 23);
    const dom = parseField(domRaw, 1, 31);
    const month = parseField(monRaw, 1, 12, MONTH_NAMES, false);
    const dow = parseField(dowRaw, 0, 6, DOW_NAMES, true);

    return {
      valid: true,
      error: null,
      input: trimmed,
      normalized,
      isMacro,
      rawFields: { minute: minRaw, hour: hourRaw, dom: domRaw, month: monRaw, dow: dowRaw },
      fields: { minute, hour, dom, month, dow },
      domWildcard: domRaw === "*" || domRaw === "?",
      dowWildcard: dowRaw === "*" || dowRaw === "?",
    };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

function formatList(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/**
 * Produce a clean, human-readable English description for a 5-field cron expression.
 */
export function describeCron(expr) {
  const parsed = parseCron(expr);
  if (!parsed.valid) {
    return `Invalid cron expression: ${parsed.error}`;
  }

  const { rawFields, fields, domWildcard, dowWildcard } = parsed;
  const parts = [];

  // Time component
  if (rawFields.minute === "*" && rawFields.hour === "*") {
    parts.push("Every minute");
  } else if (/^\*\/(\d+)$/.test(rawFields.minute) && rawFields.hour === "*") {
    const n = Number(rawFields.minute.split("/")[1]);
    parts.push(n === 1 ? "Every minute" : `Every ${n} minutes`);
  } else if (fields.minute.length === 1 && rawFields.hour === "*") {
    parts.push(
      fields.minute[0] === 0
        ? "At the start of every hour"
        : `At minute ${pad2(fields.minute[0])} past every hour`
    );
  } else if (fields.minute.length === 1 && /^\*\/(\d+)$/.test(rawFields.hour)) {
    const n = Number(rawFields.hour.split("/")[1]);
    parts.push(
      fields.minute[0] === 0
        ? `Every ${n} hours`
        : `At minute ${pad2(fields.minute[0])} past every ${n} hours`
    );
  } else if (fields.minute.length === 1 && fields.hour.length === 1) {
    parts.push(`At ${pad2(fields.hour[0])}:${pad2(fields.minute[0])}`);
  } else if (fields.minute.length === 1 && fields.hour.length <= 6) {
    const times = fields.hour.map((h) => `${pad2(h)}:${pad2(fields.minute[0])}`);
    parts.push(`At ${formatList(times)}`);
  } else {
    const minText =
      rawFields.minute === "*"
        ? "every minute"
        : /^\*\/(\d+)$/.test(rawFields.minute)
          ? `every ${rawFields.minute.split("/")[1]} minutes`
          : `at minute ${rawFields.minute}`;
    const hrText =
      rawFields.hour === "*"
        ? "of every hour"
        : /^\*\/(\d+)$/.test(rawFields.hour)
          ? `during every ${rawFields.hour.split("/")[1]} hours`
          : `during hour ${rawFields.hour}`;
    parts.push(`${minText.charAt(0).toUpperCase()}${minText.slice(1)} ${hrText}`);
  }

  // Day-of-month & Day-of-week
  if (!domWildcard && !dowWildcard) {
    const domStr = `on day ${rawFields.dom} of the month`;
    const dowStr = describeDow(fields.dow);
    parts.push(`${domStr} OR ${dowStr}`);
  } else if (!domWildcard) {
    if (fields.dom.length === 1) {
      parts.push(`on day ${fields.dom[0]} of the month`);
    } else {
      parts.push(`on days ${rawFields.dom} of the month`);
    }
  } else if (!dowWildcard) {
    parts.push(describeDow(fields.dow));
  } else if (rawFields.hour !== "*" || fields.minute.length === 1) {
    if (!parts[0].includes("every minute") && !parts[0].includes("every hour") && !parts[0].includes("Every ")) {
      parts.push("every day");
    }
  }

  // Month
  if (rawFields.month !== "*") {
    if (fields.month.length <= 4) {
      parts.push(`in ${formatList(fields.month.map((m) => MONTH_LABELS[m]))}`);
    } else {
      parts.push(`in months ${rawFields.month}`);
    }
  }

  return parts.join(" ");
}

function describeDow(dowList) {
  const key = dowList.join(",");
  if (key === "1,2,3,4,5") return "on weekdays (Monday through Friday)";
  if (key === "0,6") return "on weekends (Saturday and Sunday)";
  if (dowList.length === 1) return `every ${DOW_LABELS[dowList[0]]}`;
  return `on ${formatList(dowList.map((d) => DOW_LABELS[d]))}`;
}

function daysInUtcMonth(year, month1Based) {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function formatUtcTimestamp(date) {
  const y = date.getUTCFullYear();
  const m = pad2(date.getUTCMonth() + 1);
  const d = pad2(date.getUTCDate());
  const hh = pad2(date.getUTCHours());
  const mm = pad2(date.getUTCMinutes());
  const dow = DOW_SHORT[date.getUTCDay()];
  return `${y}-${m}-${d} ${hh}:${mm} UTC (${dow})`;
}

function formatInTimezone(date, timeZone) {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hour12: false,
      timeZoneName: "short",
    });
    return fmt.format(date);
  } catch {
    return formatUtcTimestamp(date);
  }
}

function formatDelta(ms) {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `in ${totalMin}m`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs < 24) return mins ? `in ${hrs}h ${mins}m` : `in ${hrs}h`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs ? `in ${days}d ${remHrs}h` : `in ${days}d`;
}

/**
 * Compute the next N execution timestamps in UTC (and formatted in optional timezone).
 * Uses deterministic field jump-ahead so even rare schedules (e.g., Feb 29) resolve quickly.
 */
export function getNextRuns(expr, options = {}) {
  const {
    count = 10,
    fromDate = new Date(),
    timeZone = "UTC",
    maxYearsAhead = 8,
  } = options;

  const parsed = parseCron(expr);
  if (!parsed.valid) {
    return { valid: false, error: parsed.error, runs: [] };
  }

  const { fields, domWildcard, dowWildcard } = parsed;
  const minSet = new Set(fields.minute);
  const hourSet = new Set(fields.hour);
  const domSet = new Set(fields.dom);
  const monSet = new Set(fields.month);
  const dowSet = new Set(fields.dow);

  const startMs = fromDate instanceof Date ? fromDate.getTime() : new Date(fromDate).getTime();
  if (Number.isNaN(startMs)) {
    return { valid: false, error: "Invalid reference date.", runs: [] };
  }

  // Advance to the next whole minute strictly after fromDate
  let cursor = new Date(Math.floor(startMs / 60000) * 60000 + 60000);
  const maxYear = cursor.getUTCFullYear() + maxYearsAhead;
  const runs = [];
  let iterations = 0;
  const maxIterations = 500000;

  while (runs.length < count && cursor.getUTCFullYear() <= maxYear && iterations < maxIterations) {
    iterations += 1;
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;

    if (!monSet.has(month)) {
      const nextMonth = fields.month.find((m) => m > month);
      if (nextMonth !== undefined) {
        cursor = new Date(Date.UTC(year, nextMonth - 1, 1, 0, 0, 0));
      } else {
        cursor = new Date(Date.UTC(year + 1, fields.month[0] - 1, 1, 0, 0, 0));
      }
      continue;
    }

    const dom = cursor.getUTCDate();
    const dow = cursor.getUTCDay();
    const dayMatches =
      domWildcard && dowWildcard
        ? true
        : !domWildcard && !dowWildcard
          ? domSet.has(dom) || dowSet.has(dow)
          : !domWildcard
            ? domSet.has(dom)
            : dowSet.has(dow);

    if (!dayMatches) {
      const dim = daysInUtcMonth(year, month);
      if (dom < dim) {
        cursor = new Date(Date.UTC(year, month - 1, dom + 1, 0, 0, 0));
      } else {
        cursor = new Date(Date.UTC(year, month, 1, 0, 0, 0));
      }
      continue;
    }

    const hour = cursor.getUTCHours();
    if (!hourSet.has(hour)) {
      const nextHour = fields.hour.find((h) => h > hour);
      if (nextHour !== undefined) {
        cursor = new Date(Date.UTC(year, month - 1, dom, nextHour, fields.minute[0], 0));
      } else {
        cursor = new Date(Date.UTC(year, month - 1, dom + 1, 0, 0, 0));
      }
      continue;
    }

    const minute = cursor.getUTCMinutes();
    if (!minSet.has(minute)) {
      const nextMin = fields.minute.find((m) => m > minute);
      if (nextMin !== undefined) {
        cursor = new Date(Date.UTC(year, month - 1, dom, hour, nextMin, 0));
      } else {
        cursor = new Date(Date.UTC(year, month - 1, dom, hour + 1, 0, 0));
      }
      continue;
    }

    runs.push({
      index: runs.length + 1,
      isoUtc: cursor.toISOString(),
      utcLabel: formatUtcTimestamp(cursor),
      localLabel: formatInTimezone(cursor, timeZone),
      epochMs: cursor.getTime(),
      deltaHuman: formatDelta(cursor.getTime() - startMs),
    });

    cursor = new Date(cursor.getTime() + 60000);
  }

  return {
    valid: true,
    error: null,
    normalized: parsed.normalized,
    description: describeCron(parsed.normalized),
    timeZone,
    runs,
  };
}

/**
 * Lint a cron expression for common production pitfalls.
 */
export function lintCron(expr) {
  const parsed = parseCron(expr);
  if (!parsed.valid) {
    return [{ level: "error", title: "Invalid syntax", detail: parsed.error }];
  }

  const warnings = [];
  const { fields, domWildcard, dowWildcard, rawFields } = parsed;

  if (!domWildcard && !dowWildcard) {
    warnings.push({
      level: "warn",
      title: "DOM + DOW OR-semantics trap",
      detail:
        "In Vixie/POSIX cron, specifying both Day-of-Month and Day-of-Week runs when EITHER matches (logical OR), not both. Verify the next-10-runs table carefully.",
    });
  }

  if (fields.minute.length >= 15 && fields.hour.length === 24) {
    warnings.push({
      level: "warn",
      title: "High-frequency overlap & GitHub Actions throttle",
      detail:
        "Runs more frequently than every 5 minutes. Wrap Linux jobs with `flock -n` to prevent pile-ups, and note GitHub Actions enforces a 5-minute minimum schedule interval.",
    });
  }

  if (fields.dom.includes(31)) {
    warnings.push({
      level: "info",
      title: "Day 31 skips shorter months",
      detail:
        "Day 31 only fires in Jan, Mar, May, Jul, Aug, Oct, and Dec. For true last-day-of-month execution, use Quartz `L` or a shell guard checking tomorrow's date.",
    });
  }

  if (fields.month.length === 1 && fields.month[0] === 2 && fields.dom.every((d) => d > 29)) {
    warnings.push({
      level: "error",
      title: "Impossible calendar date",
      detail: "February never has 30 or 31 days; this expression will never execute.",
    });
  }

  if (rawFields.hour !== "*" && fields.hour.some((h) => h === 2 || h === 3)) {
    warnings.push({
      level: "info",
      title: "DST transition awareness",
      detail:
        "Running at 02:00–03:00 in a local timezone with Daylight Saving Time can skip or double-fire twice a year. Prefer UTC for production cron schedulers.",
    });
  }

  if (warnings.length === 0) {
    warnings.push({
      level: "ok",
      title: "Clean schedule",
      detail: "No Vixie DOM/DOW conflicts, impossible dates, or high-frequency overlap warnings detected.",
    });
  }

  return warnings;
}

function unixDowToQuartz(rawDow) {
  if (rawDow === "*" || rawDow === "?") return "?";
  // Convert numeric 0-7 to Quartz 1-7 (SUN=1..SAT=7), keeping named tokens intact
  return rawDow.replace(/\d+/g, (m) => {
    const n = Number(m);
    if (n === 0 || n === 7) return "1";
    return String(n + 1);
  });
}

function quartzDowToUnix(rawDow) {
  if (rawDow === "*" || rawDow === "?") return "*";
  const upper = rawDow.toUpperCase();
  if (/[A-Z]/.test(upper)) {
    return upper.replace(/L|#/g, "");
  }
  return upper.replace(/\d+/g, (m) => {
    const n = Number(m);
    if (n === 1) return "0";
    if (n >= 2 && n <= 7) return String(n - 1);
    return m;
  });
}

/**
 * Convert a 5-field Unix cron expression into Quartz, GitHub Actions, AWS EventBridge,
 * and Kubernetes CronJob syntax.
 */
export function convertCronDialects(expr, command = "/usr/local/bin/job.sh") {
  const parsed = parseCron(expr);
  if (!parsed.valid) {
    return { valid: false, error: parsed.error };
  }

  const { rawFields, domWildcard, dowWildcard } = parsed;
  const unixExpr = parsed.normalized;

  // Quartz requires '?' in either DOM or DOW
  let qDom = rawFields.dom;
  let qDow = rawFields.dow;
  if (domWildcard && dowWildcard) {
    qDom = "*";
    qDow = "?";
  } else if (!dowWildcard) {
    qDom = "?";
    qDow = unixDowToQuartz(rawFields.dow);
  } else {
    qDow = "?";
  }
  const quartz6 = `0 ${rawFields.minute} ${rawFields.hour} ${qDom} ${rawFields.month} ${qDow}`;
  const quartz7 = `${quartz6} *`;

  // AWS EventBridge: 6 fields (min hr dom mon dow year) with ? rule
  const awsExpr = `cron(${rawFields.minute} ${rawFields.hour} ${qDom} ${rawFields.month} ${qDow} *)`;

  // GitHub Actions YAML
  const ghaYaml = [
    "on:",
    "  schedule:",
    `    - cron: '${unixExpr}' # UTC only`,
    "  workflow_dispatch: {}",
  ].join("\n");

  // Kubernetes CronJob YAML
  const k8sYaml = [
    "apiVersion: batch/v1",
    "kind: CronJob",
    "metadata:",
    "  name: scheduled-task",
    "spec:",
    `  schedule: "${unixExpr}"`,
    '  timeZone: "Etc/UTC"',
    "  concurrencyPolicy: Forbid",
  ].join("\n");

  // Linux crontab entry
  const crontabLine = `${unixExpr} /usr/bin/flock -n /tmp/job.lock ${command} >> /var/log/cron-job.log 2>&1`;

  return {
    valid: true,
    error: null,
    unix: unixExpr,
    quartz6,
    quartz7,
    awsEventBridge: awsExpr,
    githubActionsYaml: ghaYaml,
    kubernetesYaml: k8sYaml,
    crontabLine,
    notes: [
      !domWildcard && !dowWildcard
        ? "Quartz and AWS EventBridge forbid specifying both DOM and DOW; DOW was prioritized and DOM set to '?'."
        : "Converted cleanly with Quartz '?' mutual-exclusion rule applied.",
      "GitHub Actions schedules always execute in UTC and may experience 3–15 minute queue delays during peak top-of-hour windows.",
    ],
  };
}

/**
 * Convert a 6-field or 7-field Quartz cron expression back to standard 5-field Unix / GitHub Actions cron.
 */
export function parseQuartzToUnix(quartzExpr) {
  if (typeof quartzExpr !== "string" || !quartzExpr.trim()) {
    return { valid: false, error: "Quartz expression cannot be empty." };
  }

  const parts = quartzExpr.trim().replace(/\s+/g, " ").split(" ");
  if (parts.length !== 6 && parts.length !== 7) {
    return {
      valid: false,
      error: `Expected 6 or 7 Quartz fields (sec min hour dom mon dow [year]), got ${parts.length}.`,
    };
  }

  const [sec, min, hr, dom, mon, dow, year = "*"] = parts;
  const warnings = [];

  if (sec !== "0" && sec !== "*") {
    warnings.push(`Sub-minute seconds field ('${sec}') is dropped in 5-field Unix/GitHub Actions cron.`);
  }
  if (/[LW#]/i.test(dom) || /[LW#]/i.test(dow)) {
    warnings.push("Quartz special tokens (L, W, #) are not supported in standard POSIX cron; review converted expression.");
  }
  if (year !== "*") {
    warnings.push(`Year constraint ('${year}') is not supported in 5-field cron and was dropped.`);
  }

  const unixDom = dom === "?" ? "*" : dom.replace(/[LW]/gi, "");
  const unixDow = quartzDowToUnix(dow);
  const unixExpr = `${min} ${hr} ${unixDom || "*"} ${mon} ${unixDow || "*"}`;
  const check = parseCron(unixExpr);

  if (!check.valid) {
    return {
      valid: false,
      error: `Converted expression '${unixExpr}' is not valid 5-field cron: ${check.error}`,
      warnings,
    };
  }

  return {
    valid: true,
    error: null,
    quartzInput: parts.join(" "),
    unix: check.normalized,
    description: describeCron(check.normalized),
    githubActionsYaml: `on:\n  schedule:\n    - cron: '${check.normalized}' # UTC only`,
    warnings,
  };
}

/**
 * Build a 5-field cron expression from structured builder inputs.
 */
export function buildCronExpression({
  minute = "*",
  hour = "*",
  dom = "*",
  month = "*",
  dow = "*",
  timeZone = "UTC",
  fromDate = new Date(),
} = {}) {
  const expr = `${minute} ${hour} ${dom} ${month} ${dow}`.trim();
  const parsed = parseCron(expr);
  if (!parsed.valid) {
    return { valid: false, error: parsed.error, expression: expr };
  }
  const sim = getNextRuns(parsed.normalized, { count: 10, fromDate, timeZone });
  const dialects = convertCronDialects(parsed.normalized);
  const warnings = lintCron(parsed.normalized);
  return {
    valid: true,
    error: null,
    expression: parsed.normalized,
    description: sim.description,
    runs: sim.runs,
    dialects,
    warnings,
  };
}
