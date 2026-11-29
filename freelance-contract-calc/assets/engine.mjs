/**
 * Global Freelance Rate, Retainer & SOW Hub — Pure ESM Calculation & SOW Engine
 * Zero external dependencies. Runs identically in browsers and Node.js 18+.
 */

export const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  CAD: "C$",
  AUD: "A$",
};

export const URGENCY_MULTIPLIERS = {
  standard: { label: "Standard Queue (1.0x)", multiplier: 1.0 },
  priority: { label: "Priority Turnaround (1.25x)", multiplier: 1.25 },
  rush: { label: "Rush / Compressed Timeline (1.5x)", multiplier: 1.5 },
  emergency: { label: "Weekend / Emergency (2.0x)", multiplier: 2.0 },
};

export const LATE_FEE_JURISDICTIONS = {
  us_general: {
    label: "US Commercial Contract (Typical 1.5%/mo)",
    defaultMonthlyPct: 1.5,
    note: "Most US B2B consulting agreements specify 1.0%–1.5% per month (12%–18% APR) or the maximum rate permitted by state law.",
  },
  uk_late_payment: {
    label: "UK Late Payment of Commercial Debts Act (BoE + 8%)",
    defaultMonthlyPct: 1.05,
    note: "Under UK statutory B2B rules, suppliers may claim Bank of England base rate + 8% simple annual interest plus £40/£70/£100 fixed recovery costs.",
  },
  eu_late_payment: {
    label: "EU Late Payment Directive 2011/7/EU (ECB + 8%)",
    defaultMonthlyPct: 0.95,
    note: "EU B2B Directive allows ECB reference rate + at least 8% annual interest plus a minimum €40 fixed recovery fee.",
  },
  custom: {
    label: "Custom Contract Terms",
    defaultMonthlyPct: 1.5,
    note: "Verify your contractual late fee does not exceed statutory usury or commercial debt limits in the governing jurisdiction.",
  },
};

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function clamp(val, min, max) {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.min(Math.max(num, min), max);
}

export function formatMoney(amount, currency = "USD") {
  const sym = CURRENCY_SYMBOLS[currency] || "$";
  const rounded = round2(amount);
  const absFormatted = Math.abs(rounded).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return rounded < 0 ? `-${sym}${absFormatted}` : `${sym}${absFormatted}`;
}

/**
 * 1. Freelance Day-Rate & Utilization Calculator
 */
export function calculateDayRate({
  targetAnnualIncome = 120000,
  annualOverhead = 12000,
  taxReservePct = 28,
  workingWeeksPerYear = 46,
  billableHoursPerWeek = 25,
  hoursPerDay = 8,
  profitMarginPct = 15,
  fxBufferPct = 0,
} = {}) {
  const targetNet = Math.max(0, Number(targetAnnualIncome) || 0);
  const overhead = Math.max(0, Number(annualOverhead) || 0);
  const taxPct = clamp(taxReservePct, 0, 65);
  const weeks = clamp(workingWeeksPerYear, 1, 52);
  const billablePerWeek = clamp(billableHoursPerWeek, 1, 80);
  const dayHours = clamp(hoursPerDay, 1, 16);
  const marginPct = clamp(profitMarginPct, 0, 100);
  const fxPct = clamp(fxBufferPct, 0, 20);

  // Pre-tax revenue needed so that (gross - overhead) * (1 - taxPct/100) >= targetNet
  const preTaxProfitNeeded = targetNet / (1 - taxPct / 100);
  const baseGrossNeeded = preTaxProfitNeeded + overhead;
  const grossRevenueNeeded =
    baseGrossNeeded * (1 + marginPct / 100) * (1 + fxPct / 100);

  const totalBillableHours = weeks * billablePerWeek;
  const hourlyRate = grossRevenueNeeded / totalBillableHours;
  const dayRate = hourlyRate * dayHours;
  const weeklyRate = hourlyRate * billablePerWeek;
  const monthlyGross = grossRevenueNeeded / 12;
  const totalWorkingHours = weeks * 40;
  const effectiveUtilizationPct = (totalBillableHours / totalWorkingHours) * 100;

  return {
    grossRevenueNeeded: round2(grossRevenueNeeded),
    totalBillableHours: round2(totalBillableHours),
    hourlyRate: round2(hourlyRate),
    dayRate: round2(dayRate),
    weeklyRate: round2(weeklyRate),
    monthlyGross: round2(monthlyGross),
    effectiveUtilizationPct: round2(effectiveUtilizationPct),
    taxReserveAnnual: round2(preTaxProfitNeeded * (taxPct / 100)),
  };
}

/**
 * 2. Monthly Retainer Pricing & Overage Calculator
 */
export function calculateRetainer({
  baseHourlyRate = 125,
  monthlyHours = 40,
  commitmentMonths = 6,
  discountPct = 10,
  rolloverCapPct = 15,
  overageMultiplier = 1.2,
  overageHours = 0,
} = {}) {
  const rate = Math.max(1, Number(baseHourlyRate) || 1);
  const hours = Math.max(1, Number(monthlyHours) || 1);
  const months = clamp(commitmentMonths, 1, 36);
  const discount = clamp(discountPct, 0, 40);
  const rolloverPct = clamp(rolloverCapPct, 0, 100);
  const overageMult = clamp(overageMultiplier, 1, 3);
  const extraHours = Math.max(0, Number(overageHours) || 0);

  const standardMonthlyCost = rate * hours;
  const discountedHourlyRate = rate * (1 - discount / 100);
  const monthlyRetainerFee = discountedHourlyRate * hours;
  const clientSavingsPerMonth = standardMonthlyCost - monthlyRetainerFee;
  const totalContractValue = monthlyRetainerFee * months;
  const maxRolloverHours = (hours * rolloverPct) / 100;
  const overageHourlyRate = rate * overageMult;
  const overageCharge = extraHours * overageHourlyRate;
  const totalMonthlyWithOverage = monthlyRetainerFee + overageCharge;

  return {
    standardMonthlyCost: round2(standardMonthlyCost),
    discountedHourlyRate: round2(discountedHourlyRate),
    monthlyRetainerFee: round2(monthlyRetainerFee),
    clientSavingsPerMonth: round2(clientSavingsPerMonth),
    totalContractValue: round2(totalContractValue),
    maxRolloverHours: round2(maxRolloverHours),
    overageHourlyRate: round2(overageHourlyRate),
    overageCharge: round2(overageCharge),
    totalMonthlyWithOverage: round2(totalMonthlyWithOverage),
  };
}

/**
 * 3. Scope Creep & Change Order Calculator
 */
export function calculateScopeCreep({
  originalBudget = 12000,
  originalHours = 80,
  extraHours = 20,
  hourlyRate = null,
  urgencyTier = "priority",
  pmOverheadPct = 10,
} = {}) {
  const origBudget = Math.max(0, Number(originalBudget) || 0);
  const origHours = Math.max(1, Number(originalHours) || 1);
  const addedHours = Math.max(0, Number(extraHours) || 0);
  const baseHourlyRate =
    hourlyRate !== null && hourlyRate !== "" && Number(hourlyRate) > 0
      ? Number(hourlyRate)
      : origBudget / origHours;

  const tierInfo =
    URGENCY_MULTIPLIERS[urgencyTier] || URGENCY_MULTIPLIERS.standard;
  const pmPct = clamp(pmOverheadPct, 0, 50);

  const effectiveChangeHourlyRate = baseHourlyRate * tierInfo.multiplier;
  const changeOrderSubtotal = addedHours * effectiveChangeHourlyRate;
  const pmOverheadFee = changeOrderSubtotal * (pmPct / 100);
  const changeOrderTotal = changeOrderSubtotal + pmOverheadFee;
  const revisedProjectTotal = origBudget + changeOrderTotal;
  const budgetIncreasePct =
    origBudget > 0 ? (changeOrderTotal / origBudget) * 100 : 0;

  // What happens if the freelancer absorbs the extra hours without a change order
  const effectiveRateWithoutChangeOrder =
    origBudget / (origHours + addedHours);
  const hourlyRateErosion =
    origBudget / origHours - effectiveRateWithoutChangeOrder;

  return {
    baseHourlyRate: round2(baseHourlyRate),
    urgencyMultiplier: tierInfo.multiplier,
    urgencyLabel: tierInfo.label,
    effectiveChangeHourlyRate: round2(effectiveChangeHourlyRate),
    changeOrderSubtotal: round2(changeOrderSubtotal),
    pmOverheadFee: round2(pmOverheadFee),
    changeOrderTotal: round2(changeOrderTotal),
    revisedProjectTotal: round2(revisedProjectTotal),
    budgetIncreasePct: round2(budgetIncreasePct),
    effectiveRateWithoutChangeOrder: round2(effectiveRateWithoutChangeOrder),
    hourlyRateErosion: round2(hourlyRateErosion),
  };
}

/**
 * 4. Late Payment Fee & Statutory Interest Calculator
 */
export function calculateLateFee({
  invoiceAmount = 5000,
  daysOverdue = 45,
  gracePeriodDays = 5,
  monthlyInterestPct = 1.5,
  flatAdminFee = 0,
  compounding = "simple",
  jurisdiction = "us_general",
} = {}) {
  const principal = Math.max(0, Number(invoiceAmount) || 0);
  const overdue = Math.max(0, Number(daysOverdue) || 0);
  const grace = Math.max(0, Number(gracePeriodDays) || 0);
  const monthlyRate = clamp(monthlyInterestPct, 0, 10) / 100;
  const adminFee = Math.max(0, Number(flatAdminFee) || 0);

  const billableOverdueDays = Math.max(0, overdue - grace);
  const monthsOverdue = billableOverdueDays / 30;

  let interestAmount = 0;
  if (billableOverdueDays > 0) {
    if (compounding === "monthly") {
      interestAmount = principal * (Math.pow(1 + monthlyRate, monthsOverdue) - 1);
    } else {
      interestAmount = principal * monthlyRate * monthsOverdue;
    }
  }

  const appliedFlatFee = billableOverdueDays > 0 ? adminFee : 0;
  const totalLateFee = interestAmount + appliedFlatFee;
  const totalAmountDue = principal + totalLateFee;
  const annualizedAprPct = monthlyRate * 12 * 100;
  const jurisdictionInfo =
    LATE_FEE_JURISDICTIONS[jurisdiction] || LATE_FEE_JURISDICTIONS.custom;

  return {
    billableOverdueDays,
    monthsOverdue: round2(monthsOverdue),
    interestAmount: round2(interestAmount),
    flatFee: round2(appliedFlatFee),
    totalLateFee: round2(totalLateFee),
    totalAmountDue: round2(totalAmountDue),
    annualizedAprPct: round2(annualizedAprPct),
    jurisdictionLabel: jurisdictionInfo.label,
    jurisdictionNote: jurisdictionInfo.note,
  };
}

/**
 * 5. Kill Fee & Project Cancellation Calculator
 */
export function calculateKillFee({
  totalContractValue = 15000,
  depositPaid = 5000,
  workCompletedPct = 40,
  killFeePctOfRemaining = 25,
  killFeeModel = "remaining_pct",
} = {}) {
  const total = Math.max(0, Number(totalContractValue) || 0);
  const paid = Math.max(0, Number(depositPaid) || 0);
  const completedPct = clamp(workCompletedPct, 0, 100);
  const killPct = clamp(killFeePctOfRemaining, 0, 100);

  const earnedValue = total * (completedPct / 100);
  const remainingValue = Math.max(0, total - earnedValue);

  let killFeeAmount = 0;
  if (killFeeModel === "flat_pct") {
    killFeeAmount = total * (killPct / 100);
  } else if (killFeeModel === "milestone_earned") {
    // Client pays work completed or minimum deposit floor, zero additional kill fee
    killFeeAmount = 0;
  } else {
    // Default industry standard: earned work + % of remaining unbilled value
    killFeeAmount = remainingValue * (killPct / 100);
  }

  const totalPayableOnTermination = Math.min(total, earnedValue + killFeeAmount);
  const balanceDueOrRefund = totalPayableOnTermination - paid;

  return {
    earnedValue: round2(earnedValue),
    remainingValue: round2(remainingValue),
    killFeeAmount: round2(killFeeAmount),
    totalPayableOnTermination: round2(totalPayableOnTermination),
    balanceDueOrRefund: round2(balanceDueOrRefund),
    settlementAction:
      balanceDueOrRefund > 0
        ? "Client owes final termination invoice"
        : balanceDueOrRefund < 0
        ? "Refund unearned overpayment (unless deposit is non-refundable)"
        : "Account settled — zero balance due",
  };
}

/**
 * 6. Statement of Work (SOW) & Contract Clause Generator
 */
export function generateSowClauses({
  providerName = "Acme Independent Studio LLC",
  clientName = "Northstar SaaS Inc.",
  projectTitle = "Product Design & Frontend Engineering Sprint",
  currency = "USD",
  billingModel = "fixed_milestone",
  totalFee = 12000,
  paymentTermsDays = 15,
  depositPct = 50,
  revisionRounds = 2,
  lateFeeMonthlyPct = 1.5,
  killFeePct = 25,
  ipTransferMode = "on_full_payment",
  crossBorderW8Ben = true,
  deliverables = [
    "Technical discovery specification & architecture diagram",
    "Interactive production UI components & responsive CSS",
    "Automated test suite & handoff documentation",
  ],
  startDate = "2026-12-01",
  endDate = "2027-01-15",
} = {}) {
  const fee = Math.max(0, Number(totalFee) || 0);
  const terms = clamp(paymentTermsDays, 0, 120);
  const deposit = clamp(depositPct, 0, 100);
  const revisions = clamp(revisionRounds, 0, 10);
  const latePct = clamp(lateFeeMonthlyPct, 0, 10);
  const killPct = clamp(killFeePct, 0, 100);

  const deliverableList = Array.isArray(deliverables)
    ? deliverables.map((d) => String(d).trim()).filter(Boolean)
    : String(deliverables || "")
        .split(/\r?\n/)
        .map((d) => d.replace(/^[-*•]\s*/, "").trim())
        .filter(Boolean);

  const formattedDeliverables =
    deliverableList.length > 0
      ? deliverableList.map((d, i) => `  ${i + 1}. ${d}`).join("\n")
      : "  1. Deliverables as mutually agreed in writing.";

  const depositAmount = formatMoney((fee * deposit) / 100, currency);
  const remainderAmount = formatMoney(fee - (fee * deposit) / 100, currency);
  const totalFormatted = formatMoney(fee, currency);

  let paymentClause = "";
  if (billingModel === "retainer") {
    paymentClause = `Client shall pay Provider a monthly retainer of ${totalFormatted} (${currency}), invoiced in advance on the 1st business day of each service month and due within Net-${terms} days. Unused hours do not roll over beyond 15% of the monthly allocation and expire after 30 days.`;
  } else if (billingModel === "time_and_materials") {
    paymentClause = `Services shall be billed on a Time & Materials basis against an estimated budget cap of ${totalFormatted} (${currency}). Invoices are issued bi-weekly with itemized time logs and are due within Net-${terms} days. Provider will notify Client before reaching 80% of the estimated cap.`;
  } else {
    paymentClause = `Total fixed project fee is ${totalFormatted} (${currency}), payable as follows: (a) ${deposit}% non-refundable commencement deposit (${depositAmount}) due prior to work start; and (b) remaining ${100 - deposit}% balance (${remainderAmount}) due upon milestone delivery, payable within Net-${terms} days of invoice date.`;
  }

  let ipClause = "";
  if (ipTransferMode === "license_only") {
    ipClause = `Upon receipt of full payment, Provider grants Client a worldwide, perpetual, non-exclusive license to use the Deliverables for Client's internal and commercial business operations. Provider retains ownership of all underlying source frameworks, templates, and pre-existing tools ("Background IP").`;
  } else if (ipTransferMode === "work_for_hire") {
    ipClause = `Subject to receipt of all undisputed fees in full, custom Deliverables created specifically for Client under this SOW are assigned as work made for hire, excluding Provider's pre-existing libraries, scripts, and methodologies ("Background IP"), for which Client receives a perpetual license as embedded.`;
  } else {
    ipClause = `All right, title, and interest in custom Deliverables shall transfer to Client solely upon Provider's receipt of 100% of fees due under this SOW. Until full payment clears, all Deliverables remain the exclusive property of Provider. Provider retains ownership of pre-existing Background IP.`;
  }

  const sections = [
    {
      id: "scope",
      title: "1. Engagement Overview & Schedule",
      body: `This Statement of Work ("SOW") is entered into between ${providerName} ("Provider") and ${clientName} ("Client") for "${projectTitle}". Target engagement window: ${startDate} through ${endDate}. Timelines depend on timely Client feedback within 3 business days of each milestone submission.`,
    },
    {
      id: "deliverables",
      title: "2. Scope of Deliverables",
      body: `Provider will deliver the following items in accordance with the agreed specifications:\n${formattedDeliverables}\n\nAny feature, integration, or deliverable not explicitly listed above is outside the scope of this SOW.`,
    },
    {
      id: "payment",
      title: "3. Fees & Payment Schedule",
      body: paymentClause,
    },
    {
      id: "revisions",
      title: "4. Acceptance & Revision Limits",
      body: `This SOW includes up to ${revisions} consolidated round(s) of revisions per milestone. Client has 5 business days from delivery to provide consolidated written feedback or written sign-off; deliverables not rejected in writing with specific defects within 5 business days are deemed accepted. Additional revision rounds are billed via Change Order.`,
    },
    {
      id: "change_order",
      title: "5. Scope Creep & Change Orders",
      body: `Requests for additional features, altered requirements, or accelerated timelines require a written Change Order specifying the incremental fee, urgency multiplier (if applicable), and schedule adjustment. Provider is not obligated to perform out-of-scope work until Client signs the Change Order.`,
    },
    {
      id: "late_payment",
      title: "6. Late Payment Fees & Work Suspension",
      body: `Overdue invoices accrue interest at ${latePct}% per month (or the maximum rate permitted by applicable law, whichever is lower) starting after the Net-${terms} due date. If any invoice remains unpaid more than 10 days past due, Provider may pause active work and withhold final deliverable transfer until the account is brought current.`,
    },
    {
      id: "kill_fee",
      title: "7. Cancellation & Kill Fee",
      body: `Client may terminate this SOW for convenience upon 14 days' written notice. Upon termination, Client shall pay Provider for (a) 100% of work completed and expenses incurred through the termination date, plus (b) a kill fee equal to ${killPct}% of the remaining unbilled contract value to compensate for reserved capacity. Deposits already paid are non-refundable.`,
    },
    {
      id: "ip_ownership",
      title: "8. Intellectual Property & Background Tools",
      body: ipClause,
    },
  ];

  if (crossBorderW8Ben) {
    sections.push({
      id: "tax_compliance",
      title: "9. Cross-Border Tax & W-8BEN Compliance",
      body: `Provider acts as an independent contractor and is solely responsible for applicable local income and social taxes. For US-source payments to a non-US contractor, Provider will furnish a valid IRS Form W-8BEN (or W-8BEN-E) prior to the first disbursement so Client may apply the applicable income tax treaty withholding rate without backup withholding. All wire, SWIFT, or intermediary bank fees shall be borne by Client so Provider receives the full invoiced amount in ${currency}.`,
    });
  }

  const header = `STATEMENT OF WORK (SOW) CLAUSE PACK\nProject: ${projectTitle}\nProvider: ${providerName}\nClient: ${clientName}\nCurrency: ${currency} | Total Value: ${totalFormatted}\n${"=".repeat(64)}\n`;
  const fullText =
    header +
    "\n" +
    sections.map((s) => `${s.title}\n${s.body}`).join("\n\n") +
    "\n\n---\nDisclaimer: Informational contract drafting template only; not legal advice. Have qualified counsel review before execution.";

  return {
    sections,
    sectionCount: sections.length,
    fullText,
  };
}
