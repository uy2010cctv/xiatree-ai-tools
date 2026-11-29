/**
 * Cloud Storage & Egress TCO Engine (Pure ESM, Zero Dependencies)
 * Compares AWS S3, Cloudflare R2, Backblaze B2, Google Cloud Storage (GCS),
 * Azure Blob Storage, and Bunny Storage + Bunny CDN.
 *
 * All pricing reflects published 2025/2026 standard US/NA-EU list rates in USD.
 */

export const PROVIDERS = {
  "aws-s3": {
    id: "aws-s3",
    name: "AWS S3 Standard",
    shortName: "AWS S3",
    regionNote: "us-east-1 Standard",
    storageTiers: [
      { limitGb: 51200, ratePerGb: 0.023 },
      { limitGb: 460800, ratePerGb: 0.022 },
      { limitGb: Infinity, ratePerGb: 0.021 },
    ],
    freeStorageGb: 0,
    egressFreeGb: 100,
    egressFreeMultipleOfStorage: 0,
    egressTiers: [
      { limitGb: 10140, ratePerGb: 0.09 },
      { limitGb: 40960, ratePerGb: 0.085 },
      { limitGb: 102400, ratePerGb: 0.07 },
      { limitGb: Infinity, ratePerGb: 0.05 },
    ],
    classARatePerMillion: 5.0,
    classAFreeMillions: 0,
    classBRatePerMillion: 0.4,
    classBFreeMillions: 0,
    minimumMonthlyUsd: 0,
    egressPolicy: "Tiered internet egress ($0.09/GB down to $0.05/GB after 100 GB free)",
    bestFor: "AWS-native compute pipelines, compliance, and deep S3 ecosystem integrations",
  },
  "cloudflare-r2": {
    id: "cloudflare-r2",
    name: "Cloudflare R2",
    shortName: "Cloudflare R2",
    regionNote: "Standard Global",
    storageTiers: [{ limitGb: Infinity, ratePerGb: 0.015 }],
    freeStorageGb: 10,
    egressFreeGb: Infinity,
    egressFreeMultipleOfStorage: 0,
    egressTiers: [{ limitGb: Infinity, ratePerGb: 0.0 }],
    classARatePerMillion: 4.5,
    classAFreeMillions: 1,
    classBRatePerMillion: 0.36,
    classBFreeMillions: 10,
    minimumMonthlyUsd: 0,
    egressPolicy: "Zero egress fees ($0.00/GB unlimited)",
    bestFor: "Egress-heavy public assets, SaaS media, AI weights, and multi-cloud delivery",
  },
  "backblaze-b2": {
    id: "backblaze-b2",
    name: "Backblaze B2",
    shortName: "Backblaze B2",
    regionNote: "US/EU Standard",
    storageTiers: [{ limitGb: Infinity, ratePerGb: 0.006 }],
    freeStorageGb: 10,
    egressFreeGb: 0,
    egressFreeMultipleOfStorage: 3,
    egressTiers: [{ limitGb: Infinity, ratePerGb: 0.01 }],
    classARatePerMillion: 0.0,
    classAFreeMillions: Infinity,
    classBRatePerMillion: 0.4,
    classBFreeMillions: 0.075,
    minimumMonthlyUsd: 0,
    egressPolicy: "Free egress up to 3x stored volume ($0.01/GB overage; $0 via Bandwidth Alliance)",
    bestFor: "Large archives, database backups, and storage-heavy workloads with moderate egress",
  },
  "gcs": {
    id: "gcs",
    name: "Google Cloud Storage",
    shortName: "GCS",
    regionNote: "us-central1 Standard",
    storageTiers: [{ limitGb: Infinity, ratePerGb: 0.02 }],
    freeStorageGb: 0,
    egressFreeGb: 100,
    egressFreeMultipleOfStorage: 0,
    egressTiers: [
      { limitGb: 10140, ratePerGb: 0.12 },
      { limitGb: 143360, ratePerGb: 0.11 },
      { limitGb: Infinity, ratePerGb: 0.08 },
    ],
    classARatePerMillion: 5.0,
    classAFreeMillions: 0,
    classBRatePerMillion: 0.4,
    classBFreeMillions: 0,
    minimumMonthlyUsd: 0,
    egressPolicy: "Tiered NA/EU internet egress ($0.12/GB down to $0.08/GB after 100 GB free)",
    bestFor: "GCP BigQuery/Vertex AI pipelines where data stays inside Google Cloud",
  },
  "azure-blob": {
    id: "azure-blob",
    name: "Azure Blob Storage",
    shortName: "Azure Blob",
    regionNote: "East US Hot LRS",
    storageTiers: [
      { limitGb: 51200, ratePerGb: 0.0184 },
      { limitGb: 460800, ratePerGb: 0.0177 },
      { limitGb: Infinity, ratePerGb: 0.017 },
    ],
    freeStorageGb: 0,
    egressFreeGb: 100,
    egressFreeMultipleOfStorage: 0,
    egressTiers: [
      { limitGb: 10140, ratePerGb: 0.087 },
      { limitGb: 40960, ratePerGb: 0.083 },
      { limitGb: 102400, ratePerGb: 0.07 },
      { limitGb: Infinity, ratePerGb: 0.05 },
    ],
    classARatePerMillion: 6.5,
    classAFreeMillions: 0,
    classBRatePerMillion: 0.5,
    classBFreeMillions: 0,
    minimumMonthlyUsd: 0,
    egressPolicy: "Tiered internet egress ($0.087/GB down to $0.05/GB after 100 GB free)",
    bestFor: "Enterprise Microsoft 365 / Azure AKS workloads with internal VNet traffic",
  },
  "bunny-cdn": {
    id: "bunny-cdn",
    name: "Bunny Storage + CDN",
    shortName: "Bunny CDN",
    regionNote: "Standard NA/EU Edge",
    storageTiers: [{ limitGb: Infinity, ratePerGb: 0.01 }],
    freeStorageGb: 0,
    egressFreeGb: 0,
    egressFreeMultipleOfStorage: 0,
    egressTiers: [{ limitGb: Infinity, ratePerGb: 0.01 }],
    classARatePerMillion: 0.0,
    classAFreeMillions: Infinity,
    classBRatePerMillion: 0.0,
    classBFreeMillions: Infinity,
    minimumMonthlyUsd: 1.0,
    egressPolicy: "Flat $0.01/GB Standard NA/EU CDN delivery ($0 per-request fees, $1/mo min)",
    bestFor: "Global video streaming, static assets, and edge-cached downloads with zero request fees",
  },
};

export const PROVIDER_ORDER = [
  "cloudflare-r2",
  "backblaze-b2",
  "bunny-cdn",
  "azure-blob",
  "aws-s3",
  "gcs",
];

function clampNumber(val, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Compute progressive tiered cost for a given quantity in GB.
 */
export function calculateTieredCost(billableGb, tiers) {
  let remaining = Math.max(0, billableGb);
  let total = 0;
  for (const tier of tiers) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, tier.limitGb);
    total += chunk * tier.ratePerGb;
    remaining -= chunk;
  }
  return total;
}

/**
 * Normalize workload input parameters.
 * @param {object} input
 */
export function normalizeWorkload(input = {}) {
  const storageGb = clampNumber(input.storageGb ?? 1000, 0, 1e9);
  const egressGb = clampNumber(input.egressGb ?? 10000, 0, 1e9);
  const classAMillions = clampNumber(input.classAMillions ?? 1, 0, 1e6);
  const classBMillions = clampNumber(input.classBMillions ?? 20, 0, 1e6);
  const cdnCacheHitPct = clampNumber(input.cdnCacheHitPct ?? 0, 0, 99);
  const monthlyGrowthPct = clampNumber(input.monthlyGrowthPct ?? 0, 0, 100);
  const b2BandwidthAlliance = Boolean(input.b2BandwidthAlliance ?? false);
  const bunnyVolumeTier = Boolean(input.bunnyVolumeTier ?? false);

  return {
    storageGb,
    egressGb,
    classAMillions,
    classBMillions,
    cdnCacheHitPct,
    monthlyGrowthPct,
    b2BandwidthAlliance,
    bunnyVolumeTier,
  };
}

/**
 * Calculate monthly and annual TCO for a single cloud storage provider.
 */
export function calculateProviderCost(providerId, rawWorkload = {}) {
  const provider = PROVIDERS[providerId];
  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }

  const w = normalizeWorkload(rawWorkload);

  // Storage cost
  const billableStorageGb = Math.max(0, w.storageGb - provider.freeStorageGb);
  const storageCost = calculateTieredCost(billableStorageGb, provider.storageTiers);

  // Effective origin egress after external CDN cache hit ratio.
  // For Bunny CDN, Bunny IS the CDN edge so all user egress is billed at Bunny CDN edge rates.
  const isIntegratedCdn = providerId === "bunny-cdn";
  const originEgressGb = isIntegratedCdn
    ? w.egressGb
    : w.egressGb * (1 - w.cdnCacheHitPct / 100);

  // Free egress allowance
  let freeEgressGb = provider.egressFreeGb;
  if (provider.egressFreeMultipleOfStorage > 0) {
    freeEgressGb = Math.max(
      freeEgressGb,
      w.storageGb * provider.egressFreeMultipleOfStorage
    );
  }
  if (providerId === "backblaze-b2" && w.b2BandwidthAlliance) {
    freeEgressGb = Infinity;
  }

  const billableEgressGb =
    freeEgressGb === Infinity ? 0 : Math.max(0, originEgressGb - freeEgressGb);

  let egressTiers = provider.egressTiers;
  if (providerId === "bunny-cdn" && w.bunnyVolumeTier) {
    egressTiers = [{ limitGb: Infinity, ratePerGb: 0.005 }];
  }
  const egressCost = calculateTieredCost(billableEgressGb, egressTiers);

  // Request / operations cost (Class A = writes/lists, Class B = reads)
  const billableClassAM =
    provider.classAFreeMillions === Infinity
      ? 0
      : Math.max(0, w.classAMillions - provider.classAFreeMillions);
  const billableClassBM =
    provider.classBFreeMillions === Infinity
      ? 0
      : Math.max(0, w.classBMillions - provider.classBFreeMillions);

  // CDN cache shields origin Class B GET requests for non-CDN object stores
  const effectiveClassBM = isIntegratedCdn
    ? billableClassBM
    : billableClassBM * (1 - w.cdnCacheHitPct / 100);

  const classACost = billableClassAM * provider.classARatePerMillion;
  const classBCost = effectiveClassBM * provider.classBRatePerMillion;

  const rawTotal = storageCost + egressCost + classACost + classBCost;
  const hasUsage =
    w.storageGb > 0 || w.egressGb > 0 || w.classAMillions > 0 || w.classBMillions > 0;
  const monthlyTotal = hasUsage
    ? Math.max(rawTotal, provider.minimumMonthlyUsd)
    : 0;
  const annualTotal = monthlyTotal * 12;

  const egressSharePct =
    monthlyTotal > 0 ? round2((egressCost / monthlyTotal) * 100) : 0;
  const effectivePerGbEgress =
    w.egressGb > 0 ? Number((egressCost / w.egressGb).toFixed(4)) : 0;

  return {
    providerId: provider.id,
    name: provider.name,
    shortName: provider.shortName,
    regionNote: provider.regionNote,
    storageCost: round2(storageCost),
    egressCost: round2(egressCost),
    classACost: round2(classACost),
    classBCost: round2(classBCost),
    opsCost: round2(classACost + classBCost),
    monthlyTotal: round2(monthlyTotal),
    annualTotal: round2(annualTotal),
    egressSharePct,
    effectivePerGbEgress,
    originEgressGb: round2(originEgressGb),
    billableEgressGb: round2(billableEgressGb),
    egressPolicy: provider.egressPolicy,
  };
}

/**
 * Compare all 6 cloud storage providers for a given workload.
 */
export function compareAllProviders(rawWorkload = {}, providerIds = PROVIDER_ORDER) {
  const workload = normalizeWorkload(rawWorkload);
  const results = providerIds.map((id) => calculateProviderCost(id, workload));
  const ranked = [...results].sort((a, b) => a.monthlyTotal - b.monthlyTotal);

  const cheapest = ranked[0];
  const mostExpensive = ranked[ranked.length - 1];
  const awsResult = results.find((r) => r.providerId === "aws-s3") ?? mostExpensive;

  const withDeltas = ranked.map((r, idx) => {
    const savingsVsAwsMonthly = round2(awsResult.monthlyTotal - r.monthlyTotal);
    const savingsVsAwsPct =
      awsResult.monthlyTotal > 0
        ? round2((savingsVsAwsMonthly / awsResult.monthlyTotal) * 100)
        : 0;
    const deltaVsCheapestMonthly = round2(r.monthlyTotal - cheapest.monthlyTotal);
    return {
      ...r,
      rank: idx + 1,
      savingsVsAwsMonthly,
      savingsVsAwsAnnual: round2(savingsVsAwsMonthly * 12),
      savingsVsAwsPct,
      deltaVsCheapestMonthly,
    };
  });

  // 12-month compounding projection if monthlyGrowthPct > 0
  const projection = [];
  const g = workload.monthlyGrowthPct / 100;
  let cumulativeCheapest = 0;
  let cumulativeAws = 0;

  for (let m = 1; m <= 12; m++) {
    const scale = Math.pow(1 + g, m - 1);
    const mWorkload = {
      ...workload,
      storageGb: workload.storageGb * scale,
      egressGb: workload.egressGb * scale,
      classAMillions: workload.classAMillions * scale,
      classBMillions: workload.classBMillions * scale,
    };
    const mCheapest = calculateProviderCost(cheapest.providerId, mWorkload);
    const mAws = calculateProviderCost("aws-s3", mWorkload);
    cumulativeCheapest += mCheapest.monthlyTotal;
    cumulativeAws += mAws.monthlyTotal;
    projection.push({
      month: m,
      storageGb: round2(mWorkload.storageGb),
      egressGb: round2(mWorkload.egressGb),
      cheapestMonthly: mCheapest.monthlyTotal,
      awsMonthly: mAws.monthlyTotal,
      cumulativeCheapest: round2(cumulativeCheapest),
      cumulativeAws: round2(cumulativeAws),
      cumulativeSavings: round2(cumulativeAws - cumulativeCheapest),
    });
  }

  return {
    workload,
    ranked: withDeltas,
    byId: Object.fromEntries(withDeltas.map((r) => [r.providerId, r])),
    cheapest: withDeltas[0],
    mostExpensive: withDeltas[withDeltas.length - 1],
    awsBaseline: withDeltas.find((r) => r.providerId === "aws-s3") ?? withDeltas[withDeltas.length - 1],
    maxSavingsVsAwsMonthly: round2(awsResult.monthlyTotal - cheapest.monthlyTotal),
    maxSavingsVsAwsAnnual: round2((awsResult.monthlyTotal - cheapest.monthlyTotal) * 12),
    maxSavingsVsAwsPct:
      awsResult.monthlyTotal > 0
        ? round2(((awsResult.monthlyTotal - cheapest.monthlyTotal) / awsResult.monthlyTotal) * 100)
        : 0,
    projection12m: projection,
  };
}

/**
 * Compute egress GB threshold where Cloudflare R2 becomes cheaper than Backblaze B2
 * (without Bandwidth Alliance), given a fixed storage volume in GB.
 * B2 storage = 0.006/GB, free egress = 3 * storageGb, overage = $0.01/GB.
 * R2 storage = 0.015/GB, egress = $0/GB.
 * Storage premium of R2 = 0.009 * storageGb.
 * Breakeven overage egress = (0.009 * storageGb) / 0.01 = 0.9 * storageGb.
 * Total breakeven egress = 3.9 * storageGb.
 */
export function computeR2VsB2EgressBreakeven(storageGb) {
  const s = clampNumber(storageGb, 0, 1e9);
  if (s === 0) return { storageGb: 0, breakevenEgressGb: 0, multiplier: 3.9 };
  const b2Storage = calculateProviderCost("backblaze-b2", {
    storageGb: s,
    egressGb: 0,
    classAMillions: 0,
    classBMillions: 0,
  }).storageCost;
  const r2Storage = calculateProviderCost("cloudflare-r2", {
    storageGb: s,
    egressGb: 0,
    classAMillions: 0,
    classBMillions: 0,
  }).storageCost;
  const storageDiff = Math.max(0, r2Storage - b2Storage);
  const freeEgress = s * 3;
  const overageToMatch = storageDiff / 0.01;
  const breakevenEgressGb = round2(freeEgress + overageToMatch);
  return {
    storageGb: round2(s),
    freeB2EgressGb: round2(freeEgress),
    breakevenEgressGb,
    multiplier: round2(breakevenEgressGb / s),
  };
}

export function formatUsd(amount) {
  const n = Number(amount) || 0;
  return (
    "$" +
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function formatMarkdownReport(comparison) {
  const w = comparison.workload;
  const lines = [
    `# Cloud Storage & Egress TCO Comparison`,
    ``,
    `- **Storage:** ${w.storageGb.toLocaleString("en-US")} GB`,
    `- **Monthly Egress:** ${w.egressGb.toLocaleString("en-US")} GB`,
    `- **Operations:** ${w.classAMillions}M Class A (writes) / ${w.classBMillions}M Class B (reads)`,
    `- **CDN Cache Hit Rate:** ${w.cdnCacheHitPct}%`,
    `- **Best Value:** ${comparison.cheapest.name} (${formatUsd(comparison.cheapest.monthlyTotal)}/mo — saves ${formatUsd(comparison.maxSavingsVsAwsAnnual)}/yr vs AWS S3)`,
    ``,
    `| Rank | Provider | Storage | Egress | Ops | Monthly Total | Annual Total | vs AWS S3 |`,
    `| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
  ];
  for (const r of comparison.ranked) {
    const delta =
      r.providerId === "aws-s3"
        ? "Baseline"
        : r.savingsVsAwsMonthly >= 0
          ? `-${formatUsd(r.savingsVsAwsMonthly)}/mo (-${r.savingsVsAwsPct}%)`
          : `+${formatUsd(Math.abs(r.savingsVsAwsMonthly))}/mo`;
    lines.push(
      `| #${r.rank} | ${r.name} | ${formatUsd(r.storageCost)} | ${formatUsd(r.egressCost)} | ${formatUsd(r.opsCost)} | **${formatUsd(r.monthlyTotal)}** | ${formatUsd(r.annualTotal)} | ${delta} |`
    );
  }
  return lines.join("\n");
}

export function formatCsvReport(comparison) {
  const header = [
    "rank",
    "provider_id",
    "provider_name",
    "storage_usd",
    "egress_usd",
    "ops_usd",
    "monthly_total_usd",
    "annual_total_usd",
    "egress_share_pct",
    "savings_vs_aws_monthly_usd",
  ].join(",");

  const rows = comparison.ranked.map((r) =>
    [
      r.rank,
      r.providerId,
      `"${r.name}"`,
      r.storageCost,
      r.egressCost,
      r.opsCost,
      r.monthlyTotal,
      r.annualTotal,
      r.egressSharePct,
      r.savingsVsAwsMonthly,
    ].join(",")
  );
  return [header, ...rows].join("\n");
}
