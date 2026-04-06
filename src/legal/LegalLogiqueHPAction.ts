/**
 * LEGAL LOGIQUE — HP ACTION (TENANT'S REQUEST FOR INSPECTION)
 *
 * Governs: hp_action questionnaire
 * Statutes: NYC Admin Code § 27-2005, NYC Housing Maintenance Code,
 *           NYC Civil Court Act § 110 (Housing Court jurisdiction)
 *
 * All HP Action legal rules live here and only here.
 * This file absorbs the logic previously in src/hooks/useCaseEvaluation.ts.
 * That file is now a thin shim that delegates to this class.
 *
 * The companion doc is at src/legal/__docs__/LegalLogiqueHPAction.md.
 *
 * Rules implemented
 * ─────────────────
 *   hp.nyc_jurisdiction      — property must be in NYC
 *   hp.current_tenant        — filer must be current tenant or occupant
 *   hp.conditions_ongoing    — conditions must be active, not historical
 *   hp.no_existing_case      — duplicate case check
 *   hp.urgent_conditions     — lead paint / heat / electrical → expedited
 *   hp.child_lead_priority   — child under 6 + lead paint → highest priority
 *   hp.landlord_notified     — prior notice strengthens the case
 *   hp.duration_threshold    — conditions > 30 days → stronger case
 *
 * Last reviewed: see lastReviewedAt below.
 */

import { LegalLogique } from "./LegalLogique";
import type {
  AuditEntry,
  LegalEvaluationResult,
  LegalNextStep,
} from "./LegalLogique";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

// ─── Domain-specific result type ───────────────────────────────────────────

export interface HPActionEvaluationResult extends LegalEvaluationResult {
  /** Conditions that trigger expedited HPD response */
  urgentConditions: string[];

  /** True if a child under 6 is present with lead paint — top HPD priority */
  childLeadPriority: boolean;

  /** True if landlord was notified before filing */
  landlordNotified: boolean;

  /** The computed NYC borough court county, derived from borough answer */
  courtCounty: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────

const URGENT_CONDITIONS = new Set([
  "heat_hot_water",
  "lead_paint",
  "electrical",
  "mold",
]);

const CONDITION_LABELS: Record<string, string> = {
  heat_hot_water: "no heat or hot water",
  leaks_water:    "leaks or water damage",
  mold:           "mold or mildew",
  pests:          "pest infestation",
  structural:     "structural hazards",
  electrical:     "electrical problems",
  lead_paint:     "peeling or chipping paint",
  other:          "other habitability conditions",
};

const BOROUGH_COURT: Record<string, string> = {
  manhattan:     "New York County",
  brooklyn:      "Kings County",
  bronx:         "Bronx County",
  queens:        "Queens County",
  staten_island: "Richmond County",
};

const DURATION_LABELS: Record<string, number> = {
  days:   3,
  weeks:  14,
  months: 60,
  long:   180,
};

const RULES = {
  NYC_JURISDICTION:   "hp.nyc_jurisdiction",
  CURRENT_TENANT:     "hp.current_tenant",
  CONDITIONS_ONGOING: "hp.conditions_ongoing",
  NO_EXISTING_CASE:   "hp.no_existing_case",
  URGENT_CONDITIONS:  "hp.urgent_conditions",
  CHILD_LEAD:         "hp.child_lead_priority",
  LANDLORD_NOTIFIED:  "hp.landlord_notified",
  DURATION:           "hp.duration_threshold",
} as const;

// ─── Class ─────────────────────────────────────────────────────────────────

export class LegalLogiqueHPAction extends LegalLogique<
  QuestionnaireAnswers,
  HPActionEvaluationResult
> {
  readonly templateId     = "hp_action";
  readonly displayName    = "HP Action — Legal Rules";
  readonly lastReviewedAt = "2025-03-26";
  readonly reviewedBy     = "Pending first review";
  readonly legalBasis     = [
    "NYC Admin Code § 27-2005 (landlord duty to maintain)",
    "NYC Housing Maintenance Code",
    "NYC Civil Court Act § 110 (Housing Part jurisdiction)",
    "NYC Admin Code § 27-2115 (HPD enforcement)",
  ];

  // ── evaluate ─────────────────────────────────────────────────────────────

  evaluate(answers: QuestionnaireAnswers): HPActionEvaluationResult {
    const isNYC        = this.bool(answers, "is_nyc_property");
    const isTenant     = this.bool(answers, "is_tenant_or_occupant");
    const isOngoing    = this.bool(answers, "is_current_condition");
    const hasExisting  = this.bool(answers, "has_existing_case");
    const notified     = this.bool(answers, "landlord_notified");
    const childPresent = this.str(answers, "child_under_six");
    const condTypes    = this.list(answers, "condition_categories");
    const howLong      = this.str(answers, "eval_how_long");
    const borough      = this.str(answers, "borough");
    const courtCounty  = BOROUGH_COURT[borough] ?? "";

    // Urgent conditions present
    const urgentConditions = condTypes.filter(c => URGENT_CONDITIONS.has(c))
      .map(c => CONDITION_LABELS[c] ?? c);

    const childLeadPriority =
      condTypes.includes("lead_paint") &&
      (childPresent === "lives_here" || childPresent === "visits_10hrs");

    // ── Hard gates ────────────────────────────────────────────────────────

    if (!isNYC) {
      return this._ineligible(
        "Property is not in NYC",
        "HP Actions can only be filed in NYC Housing Court for properties within the five boroughs.",
        ["The property must be in Manhattan, Brooklyn, Bronx, Queens, or Staten Island."],
        { urgentConditions, childLeadPriority, landlordNotified: notified, courtCounty }
      );
    }

    if (!isTenant) {
      return this._ineligible(
        "You must be a current tenant",
        "HP Actions require you to currently live in or have legal rights to the unit.",
        ["Only current tenants or lawful occupants may file an HP Action."],
        { urgentConditions, childLeadPriority, landlordNotified: notified, courtCounty }
      );
    }

    if (!isOngoing) {
      return this._ineligible(
        "Conditions must be ongoing",
        "HP Actions address active habitability problems, not past damage or disputes about money.",
        ["If you are seeking compensation for past damage, consider a Small Claims case instead."],
        { urgentConditions, childLeadPriority, landlordNotified: notified, courtCounty }
      );
    }

    // ── Reasons, warnings, urgentFlags ──────────────────────────────────

    const reasons:     string[] = [];
    const warnings:    string[] = [];
    const urgentFlags: string[] = [];

    reasons.push("You are a current NYC tenant with ongoing habitability conditions.");

    if (condTypes.length > 0) {
      const labels = condTypes.map(c => CONDITION_LABELS[c] ?? c);
      reasons.push(`Conditions reported: ${labels.join(", ")}.`);
    }

    if (notified) {
      reasons.push("Your landlord was notified of the conditions.");
    }

    const durationDays = DURATION_LABELS[howLong] ?? 0;
    if (durationDays >= 30) {
      reasons.push(
        `Conditions have persisted for an extended period, establishing that the landlord had reasonable time to repair and failed to do so.`
      );
    }

    if (urgentConditions.length > 0) {
      urgentConditions.forEach(c => urgentFlags.push(c));
    }

    if (childLeadPriority) {
      urgentFlags.push("child under 6 present with lead paint — HPD gives this highest inspection priority");
    }

    if (hasExisting) {
      warnings.push(
        "You indicated you already have an open Housing Court case. You may need to update that case rather than file a new HP Action."
      );
    }

    if (!notified) {
      warnings.push(
        "You have not yet notified your landlord in writing. Doing so before filing strengthens your case."
      );
    }

    if (durationDays < 7) {
      warnings.push(
        "The conditions have existed for only a few days. Landlords are generally given a reasonable opportunity to respond before court intervention is appropriate."
      );
    }

    // ── Strength ─────────────────────────────────────────────────────────

    let strongSignals = 0;
    if (notified) strongSignals++;
    if (durationDays >= 30) strongSignals++;
    if (urgentConditions.length > 0) strongSignals++;
    if (condTypes.length >= 2) strongSignals++;
    if (childLeadPriority) strongSignals++;

    const strength =
      strongSignals >= 3 ? "strong" :
      strongSignals >= 1 ? "moderate" :
      "weak";

    return {
      eligible:    true,
      strength,
      headline:    this._headline(strength),
      summary:     this._summary(strength),
      reasons,
      warnings,
      urgentFlags,
      nextSteps:   this._buildNextSteps(notified, urgentConditions.length > 0),
      urgentConditions,
      childLeadPriority,
      landlordNotified: notified,
      courtCounty,
    };
  }

  // ── auditReport ──────────────────────────────────────────────────────────

  auditReport(answers: QuestionnaireAnswers): AuditEntry[] {
    const isNYC        = this.bool(answers, "is_nyc_property");
    const isTenant     = this.bool(answers, "is_tenant_or_occupant");
    const isOngoing    = this.bool(answers, "is_current_condition");
    const hasExisting  = this.bool(answers, "has_existing_case");
    const notified     = this.bool(answers, "landlord_notified");
    const childPresent = this.str(answers, "child_under_six");
    const condTypes    = this.list(answers, "condition_categories");
    const howLong      = this.str(answers, "eval_how_long");

    const urgentPresent    = condTypes.filter(c => URGENT_CONDITIONS.has(c));
    const childLeadPriority =
      condTypes.includes("lead_paint") &&
      (childPresent === "lives_here" || childPresent === "visits_10hrs");
    const durationDays = DURATION_LABELS[howLong] ?? 0;

    return [
      {
        ruleId:     RULES.NYC_JURISDICTION,
        ruleLabel:  "Property must be located in New York City",
        legalBasis: "NYC Civil Court Act § 110",
        fired:      isNYC,
        input:      `Is NYC property: ${isNYC ? "yes" : "no"}`,
        output:     isNYC ? "Jurisdiction confirmed" : "Outside NYC — HP Action not available",
        severity:   "blocking",
      },
      {
        ruleId:     RULES.CURRENT_TENANT,
        ruleLabel:  "Filer must be a current tenant or lawful occupant",
        legalBasis: "NYC Civil Court Act § 110",
        fired:      isTenant,
        input:      `Is current tenant: ${isTenant ? "yes" : "no"}`,
        output:     isTenant ? "Confirmed current tenant" : "Not a current tenant — ineligible",
        severity:   "blocking",
      },
      {
        ruleId:     RULES.CONDITIONS_ONGOING,
        ruleLabel:  "Conditions must be currently ongoing",
        legalBasis: "NYC Admin Code § 27-2005",
        fired:      isOngoing,
        input:      `Conditions ongoing: ${isOngoing ? "yes" : "no"}`,
        output:     isOngoing ? "Ongoing conditions confirmed" : "Historical conditions only — HP Action not appropriate",
        severity:   "blocking",
      },
      {
        ruleId:     RULES.NO_EXISTING_CASE,
        ruleLabel:  "No duplicate open Housing Court case",
        legalBasis: "NYC Housing Court practice",
        fired:      !hasExisting,
        input:      `Existing case: ${hasExisting ? "yes" : "no"}`,
        output:     hasExisting
          ? "Existing case found — may need to amend rather than refile"
          : "No existing case — new filing appropriate",
        severity:   "warning",
      },
      {
        ruleId:     RULES.URGENT_CONDITIONS,
        ruleLabel:  "Urgent conditions present (heat, lead paint, electrical, mold)",
        legalBasis: "NYC Admin Code § 27-2029, § 27-2056",
        fired:      urgentPresent.length > 0,
        input:      `Conditions: ${condTypes.join(", ") || "none reported"}`,
        output:     urgentPresent.length > 0
          ? `Urgent: ${urgentPresent.map(c => CONDITION_LABELS[c]).join(", ")} — expedited HPD response warranted`
          : "No urgent conditions identified",
        severity:   "warning",
      },
      {
        ruleId:     RULES.CHILD_LEAD,
        ruleLabel:  "Child under 6 present with lead paint — highest HPD priority",
        legalBasis: "NYC Admin Code § 27-2056 (Local Law 1)",
        fired:      childLeadPriority,
        input:      `Child under 6: ${childPresent || "no"} · Lead paint: ${condTypes.includes("lead_paint") ? "yes" : "no"}`,
        output:     childLeadPriority
          ? "Highest priority — HPD must respond within 24 hours of complaint under Local Law 1"
          : "Not applicable",
        severity:   "warning",
      },
      {
        ruleId:     RULES.LANDLORD_NOTIFIED,
        ruleLabel:  "Landlord was notified of conditions before filing",
        legalBasis: "NYC Housing Court practice (not a legal requirement but strengthens case)",
        fired:      notified,
        input:      `Landlord notified: ${notified ? "yes" : "no"}`,
        output:     notified
          ? "Landlord had notice and failed to repair — strengthens case"
          : "No prior notice — case can still proceed but is weaker",
        severity:   "info",
      },
      {
        ruleId:     RULES.DURATION,
        ruleLabel:  "Conditions have persisted long enough to establish landlord negligence",
        legalBasis: "NYC Admin Code § 27-2005 (reasonable time to repair)",
        fired:      durationDays >= 30,
        input:      `Duration: ${howLong || "not provided"} (~${durationDays} days)`,
        output:     durationDays >= 30
          ? "Sufficient duration — landlord had reasonable time to repair"
          : durationDays < 7
          ? "Very recent — landlord may not yet have had reasonable time to respond"
          : "Moderate duration — borderline",
        severity:   "info",
      },
    ];
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private _headline(strength: "strong" | "moderate" | "weak"): string {
    return {
      strong:   "You have strong grounds for an HP Action",
      moderate: "You likely qualify for an HP Action",
      weak:     "You may qualify — a few things to address first",
    }[strength];
  }

  private _summary(strength: "strong" | "moderate" | "weak"): string {
    return {
      strong:   "Multiple indicators support your case. Filing an HP Action will request an HPD inspection and bring your landlord before a Housing Court judge.",
      moderate: "Your situation meets the key criteria. The court can order your landlord to make repairs.",
      weak:     "You can still file, but addressing the warnings below first will give you the best outcome.",
    }[strength];
  }

  private _ineligible(
    headline: string,
    summary: string,
    reasons: string[],
    extra: Omit<HPActionEvaluationResult, keyof LegalEvaluationResult>
  ): HPActionEvaluationResult {
    return {
      eligible:    false,
      strength:    "ineligible",
      headline,
      summary,
      reasons,
      warnings:    [],
      urgentFlags: [],
      nextSteps:   [],
      ...extra,
    };
  }

  private _buildNextSteps(
    notified: boolean,
    hasUrgent: boolean
  ): LegalNextStep[] {
    const steps: LegalNextStep[] = [];
    let n = 1;

    if (!notified) {
      steps.push({
        step:        n++,
        title:       "Notify your landlord in writing",
        description: "Send a written notice (text, email, or letter) describing each condition and requesting repairs. Keep a copy. Not legally required but strengthens your case.",
      });
    }

    steps.push({
      step:        n++,
      title:       "File at your borough's Housing Court",
      description: "Bring your completed CIV-LT-61 form to the Housing Court clerk's office. Filing is free.",
      link: { label: "Find your borough courthouse", url: "https://www.nycourts.gov/courts/nyc/housing/" },
    });

    steps.push({
      step:        n++,
      title:       "HPD inspection",
      description: "An HPD inspector will visit during your selected availability windows. Make sure someone is home.",
    });

    if (hasUrgent) {
      steps.push({
        step:        n++,
        title:       "Call 311 for an emergency inspection",
        description: "For urgent conditions (heat, lead, electrical), also call 311 to request an emergency HPD inspection while your court case proceeds.",
        link: { label: "HPD emergency contacts", url: "https://www.nyc.gov/site/hpd/about/contact-us.page" },
      });
    }

    steps.push({
      step:        n++,
      title:       "Attend your court date",
      description: "The judge will review HPD inspection results and can order your landlord to make repairs by a set deadline.",
    });

    return steps;
  }
}
