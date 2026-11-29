/**
 * US 50-State Economic Nexus & SaaS Sales Tax Calculation Engine (Pure ESM, Zero Dependencies)
 */
import { US_STATES } from "./states_data.mjs";

export { US_STATES };

const STATE_BY_CODE = new Map(US_STATES.map((s) => [s.code.toUpperCase(), s]));
const STATE_BY_SLUG = new Map(US_STATES.map((s) => [s.slug, s]));

export function getStateByCode(code) {
  if (!code || typeof code !== "string") return null;
  return STATE_BY_CODE.get(code.trim().toUpperCase()) || null;
}

export function getStateBySlug(slug) {
  if (!slug || typeof slug !== "string") return null;
  return STATE_BY_SLUG.get(slug.trim()) || null;
}

export function formatThresholdRule(state) {
  if (!state || !state.hasSalesTax || state.thresholdLogic === "none") {
    return "No statewide sales tax";
  }
  const salesStr = `$${Number(state.salesThreshold).toLocaleString("en-US")}`;
  if (state.thresholdLogic === "sales_only" || !state.txThreshold) {
    return `${salesStr} sales only`;
  }
  if (state.thresholdLogic === "and") {
    return `${salesStr} AND ${state.txThreshold} transactions`;
  }
  return `${salesStr} OR ${state.txThreshold} transactions`;
}

/**
 * Determine product taxability and effective tax rate (%) for a state.
 * @param {object} state
 * @param {"saas"|"digital_goods"|"tangible"} productType
 * @param {"b2b"|"b2c"} customerType
 */
export function getProductTaxability(state, productType = "saas", customerType = "b2b") {
  if (!state.hasSalesTax) {
    return {
      status: "no_sales_tax",
      taxable: false,
      effectiveRate: 0,
      taxableBaseRatio: 0,
      label: "No State Sales Tax",
    };
  }

  if (productType === "tangible") {
    return {
      status: "taxable",
      taxable: true,
      effectiveRate: state.avgCombinedRate,
      taxableBaseRatio: 1.0,
      label: "Taxable (Tangible Goods)",
    };
  }

  if (productType === "digital_goods") {
    const isTaxable = state.digitalGoods === "taxable";
    if (!isTaxable) {
      return {
        status: "exempt",
        taxable: false,
        effectiveRate: 0,
        taxableBaseRatio: 0,
        label: "Exempt (Digital Goods)",
      };
    }
    return {
      status: "taxable",
      taxable: true,
      effectiveRate: state.avgCombinedRate,
      taxableBaseRatio: 1.0,
      label: "Taxable (Digital Goods)",
    };
  }

  // Default: SaaS
  const saasStatus = customerType === "b2c" ? state.saasB2C : state.saasB2B;
  if (saasStatus === "exempt" || saasStatus === "no_sales_tax") {
    return {
      status: saasStatus,
      taxable: false,
      effectiveRate: 0,
      taxableBaseRatio: 0,
      label: customerType === "b2c" ? "Exempt (B2C SaaS)" : "Exempt (B2B SaaS)",
    };
  }

  if (saasStatus === "partial") {
    if (customerType === "b2b" && state.saasB2BRateOverride !== null && state.saasB2BRateOverride !== undefined) {
      return {
        status: "partial",
        taxable: true,
        effectiveRate: state.saasB2BRateOverride,
        taxableBaseRatio: 1.0,
        label: `Reduced Rate (${state.saasB2BRateOverride}% B2B SaaS)`,
      };
    }
    const ratio = state.saasEffectiveMultiplier > 0 ? state.saasEffectiveMultiplier : 1.0;
    const effRate = Number((state.avgCombinedRate * ratio).toFixed(4));
    return {
      status: "partial",
      taxable: true,
      effectiveRate: effRate,
      taxableBaseRatio: ratio,
      label: `Partially Taxable (${Math.round(ratio * 100)}% of SaaS base)`,
    };
  }

  return {
    status: "taxable",
    taxable: true,
    effectiveRate: state.avgCombinedRate,
    taxableBaseRatio: 1.0,
    label: customerType === "b2c" ? "Taxable (B2C SaaS)" : "Taxable (B2B SaaS)",
  };
}

/**
 * Evaluate economic nexus status and estimated annual tax exposure for a single state.
 */
export function evaluateStateNexus({
  stateCode,
  annualSales = 0,
  transactionCount = 0,
  productType = "saas",
  customerType = "b2b",
}) {
  const state = getStateByCode(stateCode);
  if (!state) {
    throw new Error(`Unknown US state code: ${stateCode}`);
  }

  const sales = Math.max(0, Number(annualSales) || 0);
  const txCount = Math.max(0, Math.floor(Number(transactionCount) || 0));
  const taxability = getProductTaxability(state, productType, customerType);

  if (!state.hasSalesTax || state.thresholdLogic === "none") {
    return {
      stateCode: state.code,
      stateName: state.name,
      slug: state.slug,
      region: state.region,
      hasSalesTax: false,
      annualSales: sales,
      transactionCount: txCount,
      productType,
      customerType,
      thresholdRule: formatThresholdRule(state),
      salesThreshold: null,
      txThreshold: null,
      salesPct: 0,
      txPct: 0,
      maxProgressPct: 0,
      nexusTriggered: false,
      nexusStatus: "NO_SALES_TAX",
      taxability,
      estimatedAnnualTaxExposure: 0,
      remainingSalesBuffer: null,
      remainingTxBuffer: null,
      actionSummary:
        state.code === "AK"
          ? "No statewide sales tax. Monitor Alaska ARSSTC local jurisdictions if statewide sales approach $100,000."
          : `${state.name} has no statewide sales tax. No state economic nexus sales tax registration required.`,
    };
  }

  const salesPct = state.salesThreshold ? Number(((sales / state.salesThreshold) * 100).toFixed(2)) : 0;
  const txPct = state.txThreshold ? Number(((txCount / state.txThreshold) * 100).toFixed(2)) : 0;

  const salesMet = state.salesThreshold !== null && sales >= state.salesThreshold;
  const txMet = state.txThreshold !== null && txCount >= state.txThreshold;

  let nexusTriggered = false;
  let maxProgressPct = salesPct;

  if (state.thresholdLogic === "sales_only") {
    nexusTriggered = salesMet;
    maxProgressPct = salesPct;
  } else if (state.thresholdLogic === "and") {
    nexusTriggered = salesMet && txMet;
    maxProgressPct = Math.min(salesPct, txPct);
  } else {
    // "or"
    nexusTriggered = salesMet || txMet;
    maxProgressPct = Math.max(salesPct, txPct);
  }

  let nexusStatus = "SAFE";
  if (nexusTriggered) {
    nexusStatus = "TRIGGERED";
  } else if (maxProgressPct >= 75) {
    nexusStatus = "APPROACHING";
  }

  const estimatedAnnualTaxExposure =
    nexusTriggered && taxability.taxable
      ? Number(((sales * taxability.effectiveRate) / 100).toFixed(2))
      : 0;

  const remainingSalesBuffer =
    state.salesThreshold !== null ? Math.max(0, state.salesThreshold - sales) : null;
  const remainingTxBuffer =
    state.txThreshold !== null ? Math.max(0, state.txThreshold - txCount) : null;

  let actionSummary = "";
  if (nexusTriggered && taxability.taxable) {
    actionSummary = `Economic nexus triggered in ${state.name} and your ${productType.toUpperCase()} (${customerType.toUpperCase()}) is taxable. Register with ${state.agency} and begin collecting ~${taxability.effectiveRate.toFixed(2)}%.`;
  } else if (nexusTriggered && !taxability.taxable) {
    actionSummary = `Economic nexus threshold exceeded in ${state.name}, but ${productType.toUpperCase()} (${customerType.toUpperCase()}) is currently exempt. Document exemption eligibility and verify whether zero-return filing is required.`;
  } else if (nexusStatus === "APPROACHING") {
    actionSummary = `Approaching ${state.name} nexus threshold (${maxProgressPct.toFixed(1)}%). Monitor monthly sales velocity and prepare registration workflow.`;
  } else {
    actionSummary = `Below ${state.name} economic nexus threshold (${maxProgressPct.toFixed(1)}%). Continue tracking annual sales and transaction counts.`;
  }

  return {
    stateCode: state.code,
    stateName: state.name,
    slug: state.slug,
    region: state.region,
    hasSalesTax: true,
    annualSales: sales,
    transactionCount: txCount,
    productType,
    customerType,
    thresholdRule: formatThresholdRule(state),
    salesThreshold: state.salesThreshold,
    txThreshold: state.txThreshold,
    salesPct,
    txPct,
    maxProgressPct,
    nexusTriggered,
    nexusStatus,
    taxability,
    estimatedAnnualTaxExposure,
    remainingSalesBuffer,
    remainingTxBuffer,
    actionSummary,
  };
}

/**
 * Evaluate a multi-state sales portfolio.
 * @param {Array<{stateCode: string, annualSales: number, transactionCount: number}>} entries
 * @param {{productType?: string, customerType?: string}} options
 */
export function evaluateMultiStatePortfolio(entries = [], { productType = "saas", customerType = "b2b" } = {}) {
  const results = entries
    .filter((e) => e && e.stateCode && getStateByCode(e.stateCode))
    .map((entry) =>
      evaluateStateNexus({
        stateCode: entry.stateCode,
        annualSales: entry.annualSales,
        transactionCount: entry.transactionCount,
        productType,
        customerType,
      })
    );

  const triggeredStates = results.filter((r) => r.nexusStatus === "TRIGGERED");
  const approachingStates = results.filter((r) => r.nexusStatus === "APPROACHING");
  const safeStates = results.filter((r) => r.nexusStatus === "SAFE");
  const noTaxStates = results.filter((r) => r.nexusStatus === "NO_SALES_TAX");

  const totalAnnualSales = Number(results.reduce((acc, r) => acc + r.annualSales, 0).toFixed(2));
  const totalTransactions = results.reduce((acc, r) => acc + r.transactionCount, 0);
  const totalEstimatedTaxExposure = Number(
    results.reduce((acc, r) => acc + r.estimatedAnnualTaxExposure, 0).toFixed(2)
  );
  const taxableTriggeredCount = triggeredStates.filter((r) => r.taxability.taxable).length;

  const sortedByRisk = [...results].sort((a, b) => {
    const rank = { TRIGGERED: 3, APPROACHING: 2, SAFE: 1, NO_SALES_TAX: 0 };
    if (rank[b.nexusStatus] !== rank[a.nexusStatus]) {
      return rank[b.nexusStatus] - rank[a.nexusStatus];
    }
    return b.estimatedAnnualTaxExposure - a.estimatedAnnualTaxExposure || b.maxProgressPct - a.maxProgressPct;
  });

  return {
    productType,
    customerType,
    evaluatedCount: results.length,
    triggeredCount: triggeredStates.length,
    taxableTriggeredCount,
    approachingCount: approachingStates.length,
    safeCount: safeStates.length,
    noTaxCount: noTaxStates.length,
    totalAnnualSales,
    totalTransactions,
    totalEstimatedTaxExposure,
    results: sortedByRisk,
  };
}

/**
 * Filter the 50-state directory for search & pills.
 */
export function filterStates({ query = "", region = "all", saasFilter = "all" } = {}) {
  const q = String(query || "").trim().toLowerCase();
  return US_STATES.filter((st) => {
    if (region !== "all" && st.region !== region) return false;
    if (saasFilter === "taxable" && st.saasB2B !== "taxable" && st.saasB2B !== "partial") return false;
    if (saasFilter === "exempt" && st.saasB2B !== "exempt") return false;
    if (saasFilter === "no_tax" && st.hasSalesTax) return false;
    if (q) {
      const hay = `${st.name} ${st.code} ${st.region} ${st.agency} ${st.filingNote}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function formatPortfolioCsv(portfolio) {
  const headers = [
    "State Code",
    "State Name",
    "Annual Sales (USD)",
    "Transactions",
    "Threshold Rule",
    "Progress (%)",
    "Nexus Status",
    "Product Taxability",
    "Effective Rate (%)",
    "Estimated Annual Tax Exposure (USD)",
  ];
  const rows = portfolio.results.map((r) => [
    r.stateCode,
    `"${r.stateName}"`,
    r.annualSales.toFixed(2),
    r.transactionCount,
    `"${r.thresholdRule}"`,
    r.maxProgressPct.toFixed(1),
    r.nexusStatus,
    `"${r.taxability.label}"`,
    r.taxability.effectiveRate.toFixed(2),
    r.estimatedAnnualTaxExposure.toFixed(2),
  ]);
  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

export function formatNexusMarkdown(res) {
  if (Array.isArray(res?.results)) {
    const lines = [
      `## US Multi-State Sales Tax Nexus Summary (${res.productType.toUpperCase()} · ${res.customerType.toUpperCase()})`,
      `- **States Evaluated**: ${res.evaluatedCount}`,
      `- **Nexus Triggered**: ${res.triggeredCount} (${res.taxableTriggeredCount} taxable)`,
      `- **Approaching (≥75%)**: ${res.approachingCount}`,
      `- **Total Evaluated Sales**: $${res.totalAnnualSales.toLocaleString("en-US")}`,
      `- **Est. Annual Tax Exposure**: $${res.totalEstimatedTaxExposure.toLocaleString("en-US")}`,
      "",
      "| State | Sales | Txns | Threshold | Status | Taxability | Est. Tax |",
      "|---|---:|---:|---|---|---|---|",
    ];
    for (const r of res.results) {
      lines.push(
        `| ${r.stateName} (${r.stateCode}) | $${r.annualSales.toLocaleString("en-US")} | ${r.transactionCount} | ${r.thresholdRule} | ${r.nexusStatus} | ${r.taxability.label} | $${r.estimatedAnnualTaxExposure.toLocaleString("en-US")} |`
      );
    }
    return lines.join("\n");
  }

  return [
    `## ${res.stateName} (${res.stateCode}) Economic Nexus Check`,
    `- **Annual Sales**: $${res.annualSales.toLocaleString("en-US")} | **Transactions**: ${res.transactionCount}`,
    `- **Threshold Rule**: ${res.thresholdRule}`,
    `- **Nexus Status**: ${res.nexusStatus} (${res.maxProgressPct.toFixed(1)}% of threshold)`,
    `- **Taxability**: ${res.taxability.label} (Effective Rate: ${res.taxability.effectiveRate.toFixed(2)}%)`,
    `- **Estimated Annual Tax Exposure**: $${res.estimatedAnnualTaxExposure.toLocaleString("en-US")}`,
    `- **Next Step**: ${res.actionSummary}`,
  ].join("\n");
}

export const PRESET_PORTFOLIOS = {
  bootstrapped_saas: {
    label: "Bootstrapped B2B SaaS ($680K ARR)",
    productType: "saas",
    customerType: "b2b",
    entries: [
      { stateCode: "CA", annualSales: 185000, transactionCount: 240 },
      { stateCode: "NY", annualSales: 145000, transactionCount: 130 },
      { stateCode: "TX", annualSales: 120000, transactionCount: 155 },
      { stateCode: "WA", annualSales: 112000, transactionCount: 110 },
      { stateCode: "MA", annualSales: 82000, transactionCount: 95 },
      { stateCode: "DE", annualSales: 36000, transactionCount: 42 },
    ],
  },
  indie_digital: {
    label: "Indie Digital Products ($290K B2C)",
    productType: "digital_goods",
    customerType: "b2c",
    entries: [
      { stateCode: "CA", annualSales: 65000, transactionCount: 1400 },
      { stateCode: "NY", annualSales: 52000, transactionCount: 1100 },
      { stateCode: "NJ", annualSales: 24000, transactionCount: 240 },
      { stateCode: "PA", annualSales: 38000, transactionCount: 720 },
      { stateCode: "WA", annualSales: 29000, transactionCount: 610 },
      { stateCode: "GA", annualSales: 22000, transactionCount: 215 },
      { stateCode: "OR", annualSales: 18000, transactionCount: 380 },
    ],
  },
  ecommerce_scale: {
    label: "DTC E-Commerce ($1.45M Tangible)",
    productType: "tangible",
    customerType: "b2c",
    entries: [
      { stateCode: "CA", annualSales: 520000, transactionCount: 4100 },
      { stateCode: "TX", annualSales: 310000, transactionCount: 2400 },
      { stateCode: "NY", annualSales: 260000, transactionCount: 1950 },
      { stateCode: "FL", annualSales: 145000, transactionCount: 1200 },
      { stateCode: "IL", annualSales: 115000, transactionCount: 920 },
      { stateCode: "WA", annualSales: 102000, transactionCount: 810 },
    ],
  },
};
