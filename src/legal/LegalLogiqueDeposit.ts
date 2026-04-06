/**
 * LEGAL LOGIQUE — SECURITY DEPOSIT CLAIM
 *
 * Governs: deposit_claim questionnaire
 * Statute: NYC General Obligations Law § 7-108
 *
 * All deposit-related legal rules live here and only here.
 * The companion doc is at src/legal/__docs__/LegalLogiqueDeposit.md.
 *
 * Rules implemented
 * ─────────────────
 *   deposit.amount_positive      — deposit must be > $0 to have a claim
 *   deposit.small_claims_limit   — amount owed must be ≤ $10,000
 *   deposit.14_day_rule          — landlord had 14 days to return deposit
 *   deposit.itemized_statement   — landlord must provide itemized statement
 *   deposit.one_month_cap        — deposit cannot exceed one month's rent
 *   deposit.full_withheld        — landlord kept entire deposit
 *   deposit.partial_withheld     — landlord kept partial deposit
 *
 * Last reviewed: see lastReviewedAt below.
 * To update after legal sign-off, change lastReviewedAt and reviewedBy.
 */

import { LegalLogique } from "./LegalLogique";
import type {
  AuditEntry,
  LegalEvaluationResult,
  LegalNextStep,
} from "./LegalLogique";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import { format, differenceInDays } from "date-fns";

// ─── Domain-specific result type ───────────────────────────────────────────

export interface DepositEvaluationResult extends LegalEvaluationResult {
  /** Computed amount the landlord owes: deposit_amount - amount_returned */
  amountOwed: number;

  /** True if landlord failed to return deposit within 14 days */
  isLateReturn: boolean;

  /** True if landlord failed to provide an itemized statement */
  noItemizedStatement: boolean;

  /** True if the deposit exceeded one month's rent (NYC cap violation) */
  depositExceededCap: boolean;

  /** True if the claim is within Small Claims Court limits ($10,000) */
  withinSmallClaimsLimit: boolean;
}

// ─── Rule IDs ─────────────────────────────────────────────────────────────

const RULES = {
  AMOUNT_POSITIVE:     "deposit.amount_positive",
  SMALL_CLAIMS_LIMIT:  "deposit.small_claims_limit",
  DAY_14_RULE:         "deposit.14_day_rule",
  ITEMIZED_STATEMENT:  "deposit.itemized_statement",
  ONE_MONTH_CAP:       "deposit.one_month_cap",
  FULL_WITHHELD:       "deposit.full_withheld",
  PARTIAL_WITHHELD:    "deposit.partial_withheld",
} as const;

// ─── Class ─────────────────────────────────────────────────────────────────

export class LegalLogiqueDeposit extends LegalLogique<
  QuestionnaireAnswers,
  DepositEvaluationResult
> {
  readonly templateId    = "deposit_claim";
  readonly displayName   = "Security Deposit — Legal Rules";
  readonly lastReviewedAt = "2025-03-26";
  readonly reviewedBy    = "Pending first review";
  readonly legalBasis    = [
    "NYC General Obligations Law § 7-108",
    "NYC Civil Practice Law and Rules § 1801 (Small Claims)",
  ];

  // ── evaluate ─────────────────────────────────────────────────────────────

  evaluate(answers: QuestionnaireAnswers): DepositEvaluationResult {
    const depositAmount  = this.amount(answers, "deposit_amount");
    const amountReturned = this.amount(answers, "amount_returned");
    const amountOwed     = Math.max(depositAmount - amountReturned, 0);
    const monthlyRent    = this.amount(answers, "monthly_rent");

    const moveOutRaw = answers["Date_of_Occurrence_or_Transaction"];
    const moveOutDate = moveOutRaw instanceof Date ? moveOutRaw : null;
    const daysSinceMoveOut = moveOutDate
      ? differenceInDays(new Date(), moveOutDate)
      : null;

    const receivedStatement = this.str(answers, "received_itemized_statement");

    // ── Derived booleans ─────────────────────────────────────────────────

    const isLateReturn =
      daysSinceMoveOut !== null && daysSinceMoveOut > 14;

    const noItemizedStatement =
      receivedStatement === "no" || receivedStatement === "";

    const depositExceededCap =
      monthlyRent > 0 && depositAmount > monthlyRent;

    const withinSmallClaimsLimit = amountOwed <= 10000;

    // ── Eligibility ──────────────────────────────────────────────────────

    if (depositAmount <= 0) {
      return this._ineligible(
        "No deposit amount entered",
        "A deposit amount greater than $0 is required to file a claim.",
        { amountOwed: 0, isLateReturn, noItemizedStatement, depositExceededCap, withinSmallClaimsLimit }
      );
    }

    if (amountOwed <= 0) {
      return this._ineligible(
        "Full deposit was returned",
        "Your landlord returned the full deposit. There is no amount to claim.",
        { amountOwed: 0, isLateReturn, noItemizedStatement, depositExceededCap, withinSmallClaimsLimit }
      );
    }

    // ── Reasons ──────────────────────────────────────────────────────────

    const reasons: string[] = [];
    const warnings: string[] = [];
    const urgentFlags: string[] = [];

    reasons.push(
      `Your landlord owes you $${amountOwed.toLocaleString("en-US", { minimumFractionDigits: 2 })}.`
    );

    if (isLateReturn && daysSinceMoveOut !== null) {
      reasons.push(
        `Your landlord had 14 days to return your deposit after move-out. It has been ${daysSinceMoveOut} days — they are in violation of NYC GOL § 7-108.`
      );
    }

    if (noItemizedStatement) {
      reasons.push(
        "Your landlord did not provide an itemized statement of deductions, as required by NYC GOL § 7-108(1-a). This strengthens your case."
      );
    }

    if (depositExceededCap) {
      urgentFlags.push(
        `Your deposit ($${depositAmount.toLocaleString()}) exceeded one month's rent ($${monthlyRent.toLocaleString()}), which is illegal under NYC GOL § 7-108.`
      );
    }

    if (!withinSmallClaimsLimit) {
      warnings.push(
        `Your claim of $${amountOwed.toLocaleString()} exceeds the $10,000 Small Claims limit. You will need to file in Civil Court instead.`
      );
    }

    if (!isLateReturn && daysSinceMoveOut !== null) {
      warnings.push(
        `Your landlord is still within the 14-day return window (${daysSinceMoveOut} days since move-out). You may want to wait before filing.`
      );
    }

    // ── Strength ─────────────────────────────────────────────────────────

    let strongSignals = 0;
    if (isLateReturn) strongSignals++;
    if (noItemizedStatement) strongSignals++;
    if (amountOwed === depositAmount) strongSignals++; // full withholding
    if (depositExceededCap) strongSignals++;

    const strength =
      strongSignals >= 3 ? "strong" :
      strongSignals >= 1 ? "moderate" :
      "weak";

    const headlineMap = {
      strong:   "You have strong grounds for a deposit claim",
      moderate: "You likely have a valid deposit claim",
      weak:     "You may have a claim — a few things to address first",
    } as const;

    const summaryMap = {
      strong:   "Multiple violations of NYC GOL § 7-108 are present. Small Claims Court can order your landlord to return your deposit.",
      moderate: "Your situation meets the basic criteria for a deposit claim in Small Claims Court.",
      weak:     "You can still file, but reviewing the warnings below will improve your chances.",
    } as const;

    return {
      eligible:   true,
      strength,
      headline:   headlineMap[strength],
      summary:    summaryMap[strength],
      reasons,
      warnings,
      urgentFlags,
      nextSteps:  this._buildNextSteps(withinSmallClaimsLimit),
      amountOwed,
      isLateReturn,
      noItemizedStatement,
      depositExceededCap,
      withinSmallClaimsLimit,
    };
  }

  // ── auditReport ──────────────────────────────────────────────────────────

  auditReport(answers: QuestionnaireAnswers): AuditEntry[] {
    const depositAmount  = this.amount(answers, "deposit_amount");
    const amountReturned = this.amount(answers, "amount_returned");
    const amountOwed     = Math.max(depositAmount - amountReturned, 0);
    const monthlyRent    = this.amount(answers, "monthly_rent");

    const moveOutRaw  = answers["Date_of_Occurrence_or_Transaction"];
    const moveOutDate = moveOutRaw instanceof Date ? moveOutRaw : null;
    const daysSinceMoveOut = moveOutDate
      ? differenceInDays(new Date(), moveOutDate)
      : null;

    const receivedStatement = this.str(answers, "received_itemized_statement");
    const moveOutLabel = moveOutDate
      ? format(moveOutDate, "MMM d, yyyy")
      : "not provided";

    return [
      {
        ruleId:     RULES.AMOUNT_POSITIVE,
        ruleLabel:  "Deposit amount is greater than zero",
        legalBasis: "NYC GOL § 7-108",
        fired:      depositAmount > 0,
        input:      `Deposit: $${depositAmount.toLocaleString()}`,
        output:     depositAmount > 0
          ? "Deposit amount confirmed — claim can proceed"
          : "No deposit amount — claim cannot proceed",
        severity:   "blocking",
      },
      {
        ruleId:     RULES.SMALL_CLAIMS_LIMIT,
        ruleLabel:  "Amount owed is within Small Claims Court limit ($10,000)",
        legalBasis: "NYC CPLR § 1801",
        fired:      amountOwed <= 10000,
        input:      `Amount owed: $${amountOwed.toLocaleString()}`,
        output:     amountOwed <= 10000
          ? "Within Small Claims limit — correct court"
          : "Exceeds $10,000 — must file in Civil Court",
        severity:   amountOwed > 10000 ? "warning" : "info",
      },
      {
        ruleId:     RULES.DAY_14_RULE,
        ruleLabel:  "Landlord must return deposit within 14 days of move-out",
        legalBasis: "NYC GOL § 7-108(1-a)",
        fired:      daysSinceMoveOut !== null && daysSinceMoveOut > 14,
        input:      `Move-out: ${moveOutLabel} · Days elapsed: ${daysSinceMoveOut ?? "unknown"}`,
        output:     daysSinceMoveOut === null
          ? "Move-out date not provided — rule not evaluated"
          : daysSinceMoveOut > 14
          ? `14-day window exceeded by ${daysSinceMoveOut - 14} days — landlord in violation`
          : `Still within 14-day window (${14 - daysSinceMoveOut} days remaining)`,
        severity:   "warning",
      },
      {
        ruleId:     RULES.ITEMIZED_STATEMENT,
        ruleLabel:  "Landlord must provide itemized statement of deductions",
        legalBasis: "NYC GOL § 7-108(1-a)",
        fired:      receivedStatement === "no" || receivedStatement === "",
        input:      `Received itemized statement: ${receivedStatement || "not answered"}`,
        output:     receivedStatement === "yes"
          ? "Itemized statement received — landlord complied"
          : "No itemized statement — landlord in violation",
        severity:   "warning",
      },
      {
        ruleId:     RULES.ONE_MONTH_CAP,
        ruleLabel:  "Security deposit may not exceed one month's rent",
        legalBasis: "NYC GOL § 7-108(1-a)",
        fired:      monthlyRent > 0 && depositAmount > monthlyRent,
        input:      `Deposit: $${depositAmount.toLocaleString()} · Monthly rent: $${monthlyRent.toLocaleString()}`,
        output:     monthlyRent <= 0
          ? "Monthly rent not provided — rule not evaluated"
          : depositAmount > monthlyRent
          ? `Deposit exceeds one month's rent by $${(depositAmount - monthlyRent).toLocaleString()} — illegal`
          : "Deposit within legal limit",
        severity:   "warning",
      },
      {
        ruleId:     RULES.FULL_WITHHELD,
        ruleLabel:  "Landlord withheld the entire deposit",
        legalBasis: "NYC GOL § 7-108",
        fired:      amountReturned === 0 && depositAmount > 0,
        input:      `Returned: $${amountReturned.toLocaleString()} of $${depositAmount.toLocaleString()}`,
        output:     amountReturned === 0
          ? "Full deposit withheld — strongest case for recovery"
          : "Partial deposit returned",
        severity:   "info",
      },
      {
        ruleId:     RULES.PARTIAL_WITHHELD,
        ruleLabel:  "Landlord withheld part of the deposit",
        legalBasis: "NYC GOL § 7-108",
        fired:      amountReturned > 0 && amountOwed > 0,
        input:      `Returned: $${amountReturned.toLocaleString()} · Owed: $${amountOwed.toLocaleString()}`,
        output:     amountReturned > 0 && amountOwed > 0
          ? `Partial withholding — $${amountOwed.toLocaleString()} still owed`
          : "Not applicable",
        severity:   "info",
      },
    ];
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private _ineligible(
    headline: string,
    summary: string,
    extra: Omit<DepositEvaluationResult, keyof import("./LegalLogique").LegalEvaluationResult>
  ): DepositEvaluationResult {
    return {
      eligible:    false,
      strength:    "ineligible",
      headline,
      summary,
      reasons:     [],
      warnings:    [],
      urgentFlags: [],
      nextSteps:   [],
      ...extra,
    };
  }

  private _buildNextSteps(withinSmallClaimsLimit: boolean): LegalNextStep[] {
    const steps: LegalNextStep[] = [];
    let n = 1;

    steps.push({
      step:        n++,
      title:       "Send a demand letter",
      description: "Mail or email a written demand to your landlord requesting return of the deposit. Give them 5–7 days to respond. This is not legally required but often resolves the dispute without court.",
    });

    if (withinSmallClaimsLimit) {
      steps.push({
        step:        n++,
        title:       "File in Small Claims Court",
        description: "If the landlord does not respond, file a Statement of Claim (CIV-SC-50) at your borough's Small Claims clerk office. The filing fee is $15–$20.",
        link: { label: "NYC Small Claims Court info", url: "https://www.nycourts.gov/courts/nyc/smallclaims/" },
      });
    } else {
      steps.push({
        step:        n++,
        title:       "File in Civil Court",
        description: "Your claim exceeds $10,000 and must be filed in Civil Court rather than Small Claims Court.",
        link: { label: "NYC Civil Court info", url: "https://www.nycourts.gov/courts/nyc/civil/" },
      });
    }

    steps.push({
      step:        n++,
      title:       "Attend your hearing",
      description: "Bring your lease, receipts, photos, and any written communication with your landlord. Most deposit cases are decided the same day.",
    });

    return steps;
  }
}
