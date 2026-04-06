/**
 * LEGAL LOGIQUE — BASE CLASS & SHARED TYPES
 *
 * LegalLogique is the single auditable layer where all legal rules live.
 * Nothing outside src/legal/ should contain legal logic — questionnaire
 * templates, PDF configs, and UI components are purely structural.
 *
 * Architecture
 * ────────────
 * Each claim type has one concrete LegalLogique subclass:
 *   LegalLogiqueDeposit    →  deposit_claim questionnaire
 *   LegalLogiqueHPAction   →  hp_action questionnaire
 *
 * After a questionnaire completes, the page component calls:
 *   const logique = getLegalLogique(templateId)
 *   const result  = logique.evaluate(answers)
 *   const audit   = logique.auditReport(answers)
 *
 * The result drives the user-facing summary screen.
 * The audit drives the lawyer-facing review at /admin/legal-review.
 *
 * Review workflow
 * ───────────────
 * Each subclass has a companion doc at src/legal/__docs__/<Name>.md.
 * The doc contains:
 *   - YAML frontmatter: lastReviewedAt, reviewedBy, status
 *   - Prose description of every rule and its legal basis
 *   - <!-- COMMENT --> blocks appended by lawyers via /admin/legal-review
 *
 * The CI build warns if lastReviewedAt is more than STALE_DAYS old.
 *
 * Adding a new LegalLogique
 * ──────────────────────────
 * 1. Create src/legal/LegalLogique<Name>.ts extending this class
 * 2. Create src/legal/__docs__/LegalLogique<Name>.md
 * 3. Register in src/legal/registry.ts
 * 4. Call from the relevant page component after onComplete
 */

import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

// ─── Staleness threshold ───────────────────────────────────────────────────

/** Number of days before a legal doc is considered stale and needs re-review */
export const STALE_DAYS = 90;

// ─── Audit entry ───────────────────────────────────────────────────────────

/**
 * AuditEntry
 *
 * One entry per rule checked during evaluate(). Captures both rules
 * that fired and rules that did not — giving lawyers the full picture
 * of what was evaluated for a given set of answers.
 *
 * These are never shown to users. They appear in:
 *   - The /admin/legal-review UI (per-rule comment threads)
 *   - Appended pages of the generated PDF (for lawyers reviewing filings)
 */
export interface AuditEntry {
  /** Stable dot-namespaced identifier: "deposit.14_day_rule" */
  ruleId: string;

  /** Short human-readable rule label for display */
  ruleLabel: string;

  /** NYC statute or regulation this rule is derived from */
  legalBasis: string;

  /** True if this rule applied to the user's specific answers */
  fired: boolean;

  /**
   * Human-readable summary of the answer(s) that were evaluated.
   * e.g. "Move-out date: Sep 15 2024 · Deposit: $3,200"
   */
  input: string;

  /**
   * Human-readable conclusion drawn.
   * e.g. "14-day window expired — landlord is in violation"
   * Empty string if the rule did not fire.
   */
  output: string;

  /**
   * info     — informational, no action required
   * warning  — something to be aware of, may affect the case
   * blocking — hard eligibility gate — if fired and the rule is
   *            a disqualifier, the user should not proceed
   */
  severity: "info" | "warning" | "blocking";
}

// ─── Evaluation result ─────────────────────────────────────────────────────

/**
 * LegalEvaluationResult
 *
 * Returned by evaluate(). Drives both the user-facing summary screen
 * and the enriched PDF.
 *
 * Generic TResult allows each subclass to extend with domain-specific
 * fields (e.g. LegalLogiqueDeposit adds amountOwed, isLateReturn, etc.)
 */
export interface LegalEvaluationResult {
  /** Whether the user is eligible to proceed with this claim type */
  eligible: boolean;

  /** Overall strength of the case */
  strength: "strong" | "moderate" | "weak" | "ineligible";

  /** Short headline shown on the summary screen */
  headline: string;

  /** One-paragraph summary shown on the summary screen */
  summary: string;

  /** Bullet points explaining why the case is strong / weak */
  reasons: string[];

  /** Issues the user should address before or during filing */
  warnings: string[];

  /**
   * Conditions requiring urgent action (e.g. emergency HPD inspection).
   * Empty array if none.
   */
  urgentFlags: string[];

  /** Ordered list of what to do next */
  nextSteps: LegalNextStep[];
}

export interface LegalNextStep {
  step: number;
  title: string;
  description: string;
  link?: { label: string; url: string };
}

// ─── Abstract base class ───────────────────────────────────────────────────

/**
 * LegalLogique<TAnswers, TResult>
 *
 * TAnswers — the subset of QuestionnaireAnswers this class cares about.
 *            Usually typed as a Pick<> or a plain Record.
 * TResult  — the domain-specific result type. Must extend
 *            LegalEvaluationResult.
 *
 * Subclasses must implement:
 *   evaluate(answers)    — main rules engine
 *   auditReport(answers) — full rule-by-rule trace for lawyers
 *
 * Subclasses should NOT import from UI components or PDF utils.
 * They may import from types.ts for QuestionnaireAnswers.
 */
export abstract class LegalLogique<
  TAnswers extends QuestionnaireAnswers = QuestionnaireAnswers,
  TResult extends LegalEvaluationResult = LegalEvaluationResult,
> {
  /**
   * Matches the questionnaire templateId in the registry.
   * e.g. "deposit_claim", "hp_action"
   */
  abstract readonly templateId: string;

  /**
   * Human-readable name used in the review UI sidebar.
   * e.g. "Security Deposit — Legal Rules"
   */
  abstract readonly displayName: string;

  /**
   * ISO date string of last legal sign-off.
   * The review UI shows a warning badge when this is > STALE_DAYS old.
   * Lawyers update this via the review UI after signing off.
   */
  abstract readonly lastReviewedAt: string;

  /**
   * Name of the lawyer or team who last reviewed this file.
   * Shown in the review UI alongside lastReviewedAt.
   */
  abstract readonly reviewedBy: string;

  /**
   * NYC statutes / regulations covered by this LegalLogique.
   * Shown in the review UI header.
   * e.g. ["NYC GOL § 7-108", "NYC Admin Code § 26-512"]
   */
  abstract readonly legalBasis: string[];

  /**
   * Main entry point. Called after questionnaire completion.
   * Must be a pure function — no side effects, no async.
   */
  abstract evaluate(answers: TAnswers): TResult;

  /**
   * Returns the full rule trace for a given set of answers.
   * Every rule is listed — fired or not — so lawyers can verify
   * the logic is complete and correct.
   */
  abstract auditReport(answers: TAnswers): AuditEntry[];

  // ── Shared helpers ──────────────────────────────────────────────────────

  /** True if lastReviewedAt is more than STALE_DAYS in the past */
  get isStale(): boolean {
    const reviewed = new Date(this.lastReviewedAt);
    const age = (Date.now() - reviewed.getTime()) / (1000 * 60 * 60 * 24);
    return age > STALE_DAYS;
  }

  /** Human-readable staleness description for the UI */
  get stalenessLabel(): string {
    const reviewed = new Date(this.lastReviewedAt);
    const days = Math.floor(
      (Date.now() - reviewed.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (days === 0) return "Reviewed today";
    if (days === 1) return "Reviewed yesterday";
    if (days < 30) return `Reviewed ${days} days ago`;
    const months = Math.floor(days / 30);
    return `Reviewed ${months} month${months !== 1 ? "s" : ""} ago`;
  }

  /**
   * Safely reads a string answer, returning "" if missing.
   * Avoids repetitive null-checks in subclass rule implementations.
   */
  protected str(answers: TAnswers, key: string): string {
    const v = answers[key];
    if (v === null || v === undefined) return "";
    return String(v);
  }

  /**
   * Safely reads a boolean answer.
   * Handles both actual booleans and the string "true"/"false"
   * that JSON templates sometimes produce.
   */
  protected bool(answers: TAnswers, key: string): boolean {
    const v = answers[key];
    if (typeof v === "boolean") return v;
    if (v === "true") return true;
    return false;
  }

  /**
   * Safely reads a currency answer as a number.
   * Strips "$" and "," before parsing.
   */
  protected amount(answers: TAnswers, key: string): number {
    const v = answers[key];
    if (!v) return 0;
    const n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  /**
   * Safely reads a multiselect answer as a string array.
   */
  protected list(answers: TAnswers, key: string): string[] {
    const v = answers[key];
    if (Array.isArray(v)) return v.map(String);
    if (typeof v === "string" && v) return [v];
    return [];
  }
}
