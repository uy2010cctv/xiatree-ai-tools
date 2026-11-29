// EU 27-Country VAT, VIES Format & Reverse-Charge Engine (Zero-dependency ESM)
import { EU_COUNTRIES } from "./countries_data.mjs";

export { EU_COUNTRIES };

export const EU_OSS_THRESHOLD_EUR = 10000;

export const COUNTRY_BY_CODE = Object.fromEntries(
  EU_COUNTRIES.map((c) => [c.code, c])
);

export const COUNTRY_BY_VAT_PREFIX = Object.fromEntries(
  EU_COUNTRIES.map((c) => [c.vatPrefix, c])
);

/**
 * Look up an EU Member State by ISO 3166-1 alpha-2 code (e.g. "GR", "DE")
 * or VIES VAT prefix (e.g. "EL", "DE").
 */
export function getCountryByCode(code) {
  if (!code || typeof code !== "string") return null;
  const upper = code.trim().toUpperCase();
  return COUNTRY_BY_CODE[upper] || COUNTRY_BY_VAT_PREFIX[upper] || null;
}

/**
 * Strip whitespace, hyphens, and punctuation, uppercase, and normalize Greece GR -> EL.
 */
export function normalizeVatNumber(raw) {
  if (!raw || typeof raw !== "string") {
    return { normalized: "", rawPrefix: "", prefixCorrected: false };
  }
  const cleaned = raw.replace(/[\s.\-_/]+/g, "").toUpperCase();
  const rawPrefix = cleaned.slice(0, 2);
  if (rawPrefix === "GR") {
    return {
      normalized: `EL${cleaned.slice(2)}`,
      rawPrefix,
      prefixCorrected: true,
    };
  }
  return {
    normalized: cleaned,
    rawPrefix,
    prefixCorrected: false,
  };
}

/**
 * Validate an EU VAT ID against official VIES country regex formats.
 * Note: Format validation runs 100% locally in the browser; live active status
 * must still be confirmed against the European Commission VIES database.
 */
export function validateVatFormat(rawVat, expectedCountryCode = null) {
  const { normalized, rawPrefix, prefixCorrected } = normalizeVatNumber(rawVat);
  const errors = [];
  const notes = [];

  if (!normalized) {
    return {
      valid: false,
      normalized: "",
      vatPrefix: "",
      isoCode: "",
      countryName: "",
      expectedFormat: expectedCountryCode
        ? getCountryByCode(expectedCountryCode)?.vatFormatHuman || ""
        : "2-letter EU prefix + country-specific digits/characters",
      example: expectedCountryCode
        ? getCountryByCode(expectedCountryCode)?.sampleVat || ""
        : "DE123456789",
      errors: ["VAT ID is empty."],
      notes,
    };
  }

  if (prefixCorrected) {
    notes.push(
      "Normalized Greece ISO prefix 'GR' to official VIES VAT prefix 'EL'."
    );
  }

  const detectedPrefix = normalized.slice(0, 2);
  const detectedCountry = COUNTRY_BY_VAT_PREFIX[detectedPrefix] || null;
  const expectedCountry = expectedCountryCode
    ? getCountryByCode(expectedCountryCode)
    : null;

  if (!detectedCountry) {
    errors.push(
      `Unrecognized EU VIES prefix '${detectedPrefix}'. Must be one of the 27 EU Member State prefixes (use 'EL' for Greece).`
    );
    return {
      valid: false,
      normalized,
      vatPrefix: detectedPrefix,
      isoCode: "",
      countryName: "",
      expectedFormat: expectedCountry?.vatFormatHuman || "EU VIES 2-letter prefix + VAT number",
      example: expectedCountry?.sampleVat || "DE123456789",
      errors,
      notes,
    };
  }

  if (expectedCountry && expectedCountry.code !== detectedCountry.code) {
    errors.push(
      `Country prefix mismatch: VAT ID starts with '${detectedCountry.vatPrefix}' (${detectedCountry.name}), but buyer country is ${expectedCountry.name} (${expectedCountry.vatPrefix}).`
    );
  }

  const targetCountry = expectedCountry || detectedCountry;
  const regex = new RegExp(targetCountry.vatFormatRegex);
  const regexMatch = regex.test(normalized);

  if (!regexMatch) {
    errors.push(
      `Invalid ${targetCountry.name} VAT format. Expected ${targetCountry.vatFormatHuman} (e.g. ${targetCountry.sampleVat}).`
    );
  }

  // Country-specific structural sanity checks
  if (regexMatch && targetCountry.code === "SK") {
    const numStr = normalized.slice(2);
    if (BigInt(numStr) % 11n !== 0n) {
      notes.push(
        "Note: Slovak IČ DPH numbers are normally divisible by 11; double-check in official VIES."
      );
    }
  }

  return {
    valid: errors.length === 0,
    normalized,
    vatPrefix: detectedCountry.vatPrefix,
    isoCode: detectedCountry.code,
    countryName: detectedCountry.name,
    expectedFormat: targetCountry.vatFormatHuman,
    example: targetCountry.sampleVat,
    errors,
    notes,
  };
}

/**
 * Generate English + local-language statutory reverse-charge invoice wording.
 */
export function generateReverseChargeClause(
  buyerCountryCode,
  sellerLocation = "non_eu"
) {
  const country = getCountryByCode(buyerCountryCode);
  if (!country) {
    return {
      english:
        "Reverse Charge — VAT to be accounted for by the recipient under Article 44 and Article 196 of EU Council Directive 2006/112/EC.",
      local: "",
      directiveRef: "Article 44 & Article 196, Council Directive 2006/112/EC",
    };
  }

  const isNonEu = !sellerLocation || sellerLocation === "non_eu";
  const english = isNonEu
    ? `0% VAT — Reverse Charge (Non-EU Supplier to ${country.name} B2B Customer). Place of supply is ${country.name} under Article 44; customer to self-assess VAT under Article 196 of Council Directive 2006/112/EC.`
    : `0% VAT — Intra-EU B2B Reverse Charge. VAT to be accounted for by the recipient in ${country.name} under Article 44 and Article 196 of Council Directive 2006/112/EC.`;

  return {
    english,
    local: country.localReverseChargeClause,
    directiveRef: "Article 44, Article 196 & Article 226(11a), Directive 2006/112/EC",
  };
}

/**
 * Calculate EU VAT invoice treatment, rate, amounts, and compliance checklists.
 */
export function calculateEuVatInvoice({
  sellerLocation = "non_eu",
  buyerCountryCode = "DE",
  buyerType = "b2b",
  buyerVatNumber = "",
  netAmount = 1000,
  supplyType = "saas_digital",
  vatRateOverride = null,
} = {}) {
  const buyer = getCountryByCode(buyerCountryCode);
  if (!buyer) {
    throw new Error(`Unsupported EU buyer country code: ${buyerCountryCode}`);
  }

  const safeNet = Number.isFinite(Number(netAmount))
    ? Math.max(0, Number(netAmount))
    : 0;
  const sellerNorm = (sellerLocation || "non_eu").trim().toLowerCase();
  const sellerCountry =
    sellerNorm === "non_eu" ? null : getCountryByCode(sellerNorm);
  const isSellerEu = Boolean(sellerCountry);
  const isDomestic = isSellerEu && sellerCountry.code === buyer.code;
  const isB2B = String(buyerType).toLowerCase() === "b2b";

  const hasOverride =
    vatRateOverride !== null &&
    vatRateOverride !== "" &&
    Number.isFinite(Number(vatRateOverride)) &&
    Number(vatRateOverride) >= 0;
  const destinationRate = hasOverride
    ? Number(vatRateOverride)
    : buyer.standardRate;

  const viesValidation = buyerVatNumber
    ? validateVatFormat(buyerVatNumber, buyer.code)
    : null;
  const hasValidBuyerVat = Boolean(viesValidation && viesValidation.valid);

  let regime = "";
  let regimeBadge = "medium";
  let appliedVatRatePct = destinationRate;
  let reverseChargeApplies = false;
  let ossRequired = false;
  let ecSalesListRequired = false;
  const warnings = [];

  if (isDomestic) {
    regime = `Domestic ${buyer.name} Supply`;
    regimeBadge = "high";
    appliedVatRatePct = destinationRate;
    warnings.push(
      `Seller and buyer are both established in ${buyer.name}. Charge domestic ${buyer.localVatName} at ${appliedVatRatePct}% (unless covered by a domestic small-business exemption).`
    );
  } else if (isB2B && hasValidBuyerVat) {
    regime = isSellerEu
      ? "Intra-EU B2B Reverse Charge (0% VAT)"
      : "Non-EU to EU B2B Reverse Charge (0% VAT)";
    regimeBadge = "valid";
    appliedVatRatePct = 0;
    reverseChargeApplies = true;
    ecSalesListRequired = isSellerEu;
    warnings.push(
      `Confirm ${viesValidation.normalized} is currently ACTIVE on the official European Commission VIES portal and archive the consultation timestamp.`
    );
    if (isSellerEu) {
      warnings.push(
        "Report this 0% intra-EU B2B supply on your periodic EC Sales List (Recapitulative Statement)."
      );
    } else {
      warnings.push(
        "Non-EU suppliers do not file an EC Sales List, but must state 'Reverse Charge' and the buyer's verified EU VAT ID on the invoice."
      );
    }
  } else if (isB2B && !hasValidBuyerVat) {
    regime = "B2B Without Valid EU VAT ID (Treated as B2C)";
    regimeBadge = "critical";
    appliedVatRatePct = destinationRate;
    ossRequired = true;
    warnings.push(
      `No valid ${buyer.name} VAT ID provided. Without a VIES-verified VAT ID, you cannot apply 0% reverse charge and must charge ${buyer.name} VAT (${appliedVatRatePct}%).`
    );
    if (viesValidation && viesValidation.errors.length > 0) {
      warnings.push(...viesValidation.errors);
    }
  } else {
    // B2C Cross-border
    regime = isSellerEu
      ? `EU Cross-Border B2C — Union OSS (${buyer.name} VAT)`
      : `Non-EU to EU B2C — Non-Union OSS (${buyer.name} VAT)`;
    regimeBadge = "critical";
    appliedVatRatePct = destinationRate;
    ossRequired = true;
    if (!isSellerEu) {
      warnings.push(
        `Non-EU SaaS/digital sellers have NO EUR 10,000 threshold — ${buyer.name} VAT (${appliedVatRatePct}%) applies from EUR 1 via Non-Union OSS or a Merchant of Record (Gumroad/Paddle/Lemon Squeezy).`
      );
    } else {
      warnings.push(
        `EU-established sellers exceeding EUR 10,000 in total cross-border EU B2C sales must charge ${buyer.name} VAT (${appliedVatRatePct}%) and remit via Union OSS.`
      );
    }
  }

  if (supplyType === "goods" && !isDomestic && !reverseChargeApplies) {
    warnings.push(
      "Cross-border physical goods shipped from outside the EU under EUR 150 may use IOSS (Import One-Stop Shop); shipments over EUR 150 require customs import VAT."
    );
  }

  const vatAmount = roundCurrency(safeNet * (appliedVatRatePct / 100));
  const grossAmount = roundCurrency(safeNet + vatAmount);

  const clause = reverseChargeApplies
    ? generateReverseChargeClause(buyer.code, sellerLocation)
    : {
        english: `VAT charged at ${appliedVatRatePct}% (${buyer.name} ${buyer.localVatName}).`,
        local: "",
        directiveRef: "Article 226, Council Directive 2006/112/EC",
      };

  const mandatoryInvoiceFields = [
    "Unique sequential invoice number & issue date",
    "Supplier legal name, address, and tax/VAT registration ID (or Non-EU tax ID / W-8BEN reference)",
    `Customer legal name and ${buyer.name} billing address`,
    reverseChargeApplies
      ? `Customer VIES-verified VAT ID (${viesValidation.normalized}) + explicit 'Reverse Charge' legend`
      : `Itemized net amount, ${buyer.name} VAT rate (${appliedVatRatePct}%), and VAT amount payable`,
    "Clear description of SaaS subscription, software license, or consulting service period",
    "Total net amount, VAT amount, and gross total in invoice currency (plus EUR/local VAT equivalent if required)",
  ];

  return {
    sellerLocation: isSellerEu ? sellerCountry.code : "non_eu",
    sellerName: isSellerEu ? sellerCountry.name : "Non-EU Seller (US / Global)",
    buyerCountry: buyer,
    buyerType: isB2B ? "b2b" : "b2c",
    supplyType,
    netAmount: roundCurrency(safeNet),
    vatRatePct: appliedVatRatePct,
    vatAmount,
    grossAmount,
    regime,
    regimeBadge,
    reverseChargeApplies,
    ossRequired,
    ecSalesListRequired,
    invoiceLegend: clause,
    mandatoryInvoiceFields,
    warnings,
    viesValidation,
  };
}

/**
 * Evaluate EU OSS EUR 10,000 cross-border B2C threshold status.
 */
export function calculateOssThresholdStatus(
  annualEuB2cSalesEur,
  sellerIsEuEstablished = true
) {
  const sales = Number.isFinite(Number(annualEuB2cSalesEur))
    ? Math.max(0, Number(annualEuB2cSalesEur))
    : 0;

  if (!sellerIsEuEstablished) {
    return {
      thresholdEur: 0,
      salesEur: roundCurrency(sales),
      pctOfThreshold: sales > 0 ? 100 : 0,
      ossRequired: sales > 0,
      status: sales > 0 ? "Non-Union OSS Required (EUR 0 Threshold)" : "No EU B2C Sales Yet",
      badge: sales > 0 ? "critical" : "valid",
      guidance:
        "Non-EU businesses selling B2C digital services/SaaS to EU consumers have a EUR 0 threshold. Register for Non-Union OSS in one EU Member State or sell via a Merchant of Record.",
    };
  }

  const pct = Math.min(200, Math.round((sales / EU_OSS_THRESHOLD_EUR) * 100));
  if (sales > EU_OSS_THRESHOLD_EUR) {
    return {
      thresholdEur: EU_OSS_THRESHOLD_EUR,
      salesEur: roundCurrency(sales),
      pctOfThreshold: pct,
      ossRequired: true,
      status: "Union OSS Mandatory (> EUR 10,000)",
      badge: "critical",
      guidance:
        "Your cross-border EU B2C sales exceed EUR 10,000 across all 27 Member States combined. You must charge each buyer's destination VAT rate and file quarterly Union OSS returns.",
    };
  }
  if (sales >= EU_OSS_THRESHOLD_EUR * 0.8) {
    return {
      thresholdEur: EU_OSS_THRESHOLD_EUR,
      salesEur: roundCurrency(sales),
      pctOfThreshold: pct,
      ossRequired: false,
      status: "Approaching EUR 10,000 OSS Threshold (≥80%)",
      badge: "high",
      guidance:
        "You are within 20% of the EU-wide EUR 10,000 B2C threshold. Prepare your Union OSS registration now so destination-country VAT collection switches on cleanly.",
    };
  }
  return {
    thresholdEur: EU_OSS_THRESHOLD_EUR,
    salesEur: roundCurrency(sales),
    pctOfThreshold: pct,
    ossRequired: false,
    status: "Below EUR 10,000 Micro-Business Threshold",
    badge: "valid",
    guidance:
      "EU-established micro-businesses below EUR 10,000 in combined cross-border EU B2C sales may charge their home-country VAT rate (unless they opt into Union OSS voluntarily).",
  };
}

/**
 * Filter EU countries for directory search & pills.
 */
export function filterCountries(query = "", filter = "all") {
  const q = String(query || "").trim().toLowerCase();
  return EU_COUNTRIES.filter((c) => {
    if (filter === "eurozone" && !c.eurozone) return false;
    if (filter === "non_euro" && c.eurozone) return false;
    if (filter === "high_vat" && c.standardRate < 23) return false;
    if (filter === "low_vat" && c.standardRate > 20) return false;

    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.vatPrefix.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q) ||
      c.localVatName.toLowerCase().includes(q)
    );
  });
}

/**
 * Aggregate EU 27 VAT summary statistics.
 */
export function getEuVatSummaryStats() {
  const rates = EU_COUNTRIES.map((c) => c.standardRate);
  const avg = rates.reduce((a, b) => a + b, 0) / rates.length;
  const sorted = [...EU_COUNTRIES].sort((a, b) => a.standardRate - b.standardRate);
  return {
    totalCountries: EU_COUNTRIES.length,
    eurozoneCount: EU_COUNTRIES.filter((c) => c.eurozone).length,
    nonEuroCount: EU_COUNTRIES.filter((c) => !c.eurozone).length,
    averageStandardRate: Math.round(avg * 100) / 100,
    lowest: sorted[0],
    highest: sorted[sorted.length - 1],
  };
}

function roundCurrency(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}
