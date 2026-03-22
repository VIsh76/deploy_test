/**
 * useCaseEvaluation
 *
 * Pure function that takes completed answers from the case_evaluation
 * questionnaire and produces a structured HP Action recommendation.
 *
 * Outputs:
 *   eligible     — whether the user can file an HP Action
 *   strength     — "strong" | "moderate" | "weak"
 *   reasons[]    — why they qualify (or don't)
 *   warnings[]   — things to be aware of before filing
 *   urgentFlags  — conditions that trigger expedited HPD response
 *   nextSteps[]  — ordered list of what to do next
 */

import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

export type CaseStrength = "strong" | "moderate" | "weak" | "ineligible";

export interface HPActionEvaluation {
  eligible:     boolean;
  strength:     CaseStrength;
  headline:     string;
  summary:      string;
  reasons:      string[];
  warnings:     string[];
  urgentFlags:  string[];
  nextSteps:    NextStep[];
}

export interface NextStep {
  step:        number;
  title:       string;
  description: string;
  link?:       { label: string; url: string };
}

// ─── Condition labels ─────────────────────────────────────────────────────────

const CONDITION_LABELS: Record<string, string> = {
  heat_hot_water: "no heat or hot water",
  leaks:          "leaks or water damage",
  mold:           "mold or mildew",
  pests:          "pest infestation",
  lead_paint:     "peeling or chipping paint",
  structural:     "structural hazards",
  electrical:     "electrical problems",
  other:          "other habitability conditions",
};

// Conditions that trigger HPD emergency / expedited response
const URGENT_CONDITIONS = new Set(["heat_hot_water", "lead_paint", "mold", "electrical"]);

// ─── Evaluator ────────────────────────────────────────────────────────────────

export function evaluateHPAction(answers: QuestionnaireAnswers): HPActionEvaluation {
  const isNYC         = answers.eval_is_nyc         === true;
  const isTenant      = answers.eval_is_current_tenant === true;
  const isOngoing     = answers.eval_conditions_ongoing === true;
  const notified      = answers.eval_notified_landlord === true;
  const response      = String(answers.eval_landlord_response ?? "");
  const childPresent  = answers.eval_child_present  === true;
  const howLong       = String(answers.eval_how_long ?? "days");
  const condTypes     = (answers.eval_condition_types as string[]) ?? [];

  // ── Hard gates ───────────────────────────────────────────────────────────

  if (!isNYC) {
    return ineligible(
      "Property is not in NYC",
      "HP Actions can only be filed in NYC Housing Court.",
      ["The property must be located within the five NYC boroughs."]
    );
  }

  if (!isTenant) {
    return ineligible(
      "You must be a current tenant",
      "HP Actions require you to currently live in the apartment.",
      ["Only current tenants or lawful occupants can file an HP Action."]
    );
  }

  if (!isOngoing) {
    return ineligible(
      "Conditions must be ongoing",
      "HP Actions address active habitability conditions, not past damage.",
      ["If you are seeking money for past damage, consider a Small Claims case instead."]
    );
  }

  // ── From here, user is eligible ──────────────────────────────────────────

  const reasons:     string[] = [];
  const warnings:    string[] = [];
  const urgentFlags: string[] = [];

  // Reasons
  reasons.push("You are a current NYC tenant with ongoing habitability conditions.");

  if (condTypes.length > 0) {
    const labels = condTypes.map(c => CONDITION_LABELS[c] ?? c);
    reasons.push(`Your apartment has: ${labels.join(", ")}.`);
  }

  if (notified && ["ignored", "refused", "promised"].includes(response)) {
    reasons.push("Your landlord was notified but has not resolved the conditions.");
  }

  if (["months", "long"].includes(howLong)) {
    reasons.push("The conditions have persisted long enough to establish landlord negligence.");
  }

  // Urgent flags
  const urgentPresent = condTypes.filter(c => URGENT_CONDITIONS.has(c));
  if (urgentPresent.length > 0) {
    urgentPresent.forEach(c => urgentFlags.push(CONDITION_LABELS[c]));
  }
  if (childPresent && condTypes.includes("lead_paint")) {
    urgentFlags.push("child under 6 + lead paint — HPD gives this highest priority");
  }

  // Warnings
  if (!notified) {
    warnings.push("You haven't notified your landlord yet. Doing so (in writing) before filing strengthens your case.");
  }
  if (howLong === "days") {
    warnings.push("The conditions have only existed for a few days. Landlords are typically given reasonable time to respond before a court case is appropriate.");
  }
  if (condTypes.length === 0) {
    warnings.push("No specific conditions were selected. Be ready to describe the issues clearly to the court.");
  }

  // Strength
  let strength: CaseStrength = "moderate";
  const strongSignals =
    (notified && ["ignored", "refused"].includes(response) ? 1 : 0) +
    (["months", "long"].includes(howLong) ? 1 : 0) +
    (urgentFlags.length > 0 ? 1 : 0) +
    (condTypes.length >= 2 ? 1 : 0);

  if (strongSignals >= 3) strength = "strong";
  else if (strongSignals <= 1) strength = "weak";

  const headlineMap: Record<CaseStrength, string> = {
    strong:     "You have strong grounds for an HP Action",
    moderate:   "You likely qualify for an HP Action",
    weak:       "You may qualify — a few things to address first",
    ineligible: "HP Action is not the right path",
  };

  const summaryMap: Record<CaseStrength, string> = {
    strong:   "Your situation clearly meets the criteria. Filing an HP Action will request an HPD inspection and bring your landlord before a Housing Court judge.",
    moderate: "Based on your answers, an HP Action is a reasonable next step. The court can order your landlord to make repairs.",
    weak:     "You may still be able to file, but addressing the warnings below first will give you the best chance of success.",
    ineligible: "",
  };

  return {
    eligible:    true,
    strength,
    headline:    headlineMap[strength],
    summary:     summaryMap[strength],
    reasons,
    warnings,
    urgentFlags,
    nextSteps:   buildNextSteps({ notified, urgentFlags, childPresent }),
  };
}

// ─── Next steps builder ───────────────────────────────────────────────────────

function buildNextSteps(opts: {
  notified:     boolean;
  urgentFlags:  string[];
  childPresent: boolean;
}): NextStep[] {
  const steps: NextStep[] = [];
  let n = 1;

  if (!opts.notified) {
    steps.push({
      step:        n++,
      title:       "Notify your landlord in writing",
      description: "Send a written notice (text, email, or letter) describing each condition and asking for repairs. Keep a copy. This is not legally required but strengthens your case.",
    });
  }

  steps.push({
    step:        n++,
    title:       "Complete the HP Action intake form",
    description: "Fill out the guided intake below to prepare your Tenant's Request for Inspection (CIV-LT-61). It takes about 10 minutes.",
  });

  steps.push({
    step:        n++,
    title:       "File at your borough's Housing Court",
    description: "Bring your completed form to the Housing Court clerk's office. Filing is free. The clerk will give you a court date.",
    link: {
      label: "Find your borough courthouse",
      url:   "https://www.nycourts.gov/courts/nyc/housing/",
    },
  });

  steps.push({
    step:        n++,
    title:       "HPD inspection",
    description: "An HPD inspector will visit during your selected availability windows to verify the conditions. Make sure someone is home.",
  });

  if (opts.urgentFlags.length > 0) {
    steps.push({
      step:        n++,
      title:       "Urgent: request an emergency inspection",
      description: "For conditions involving heat, lead paint, mold, or electrical hazards, you can also call 311 to request an emergency HPD inspection while your court case proceeds.",
      link: {
        label: "HPD emergency contacts",
        url:   "https://www.nyc.gov/site/hpd/about/contact-us.page",
      },
    });
  }

  steps.push({
    step:        n++,
    title:       "Attend your court date",
    description: "The judge will review the HPD inspection results and can order your landlord to make repairs by a set deadline.",
  });

  return steps;
}

// ─── Ineligible helper ────────────────────────────────────────────────────────

function ineligible(headline: string, summary: string, reasons: string[]): HPActionEvaluation {
  return {
    eligible:    false,
    strength:    "ineligible",
    headline,
    summary,
    reasons,
    warnings:    [],
    urgentFlags: [],
    nextSteps:   [],
  };
}
