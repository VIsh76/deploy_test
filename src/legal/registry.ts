/**
 * LEGAL LOGIQUE REGISTRY
 *
 * Maps questionnaire templateId → LegalLogique instance.
 *
 * Auto-wiring: after any questionnaire completes, call getLegalLogique()
 * with the templateId. If a LegalLogique exists for that template, run it.
 * If not (e.g. a template has no legal rules yet), null is returned and
 * the flow continues without evaluation.
 *
 * Adding a new LegalLogique
 * ─────────────────────────
 *   1. Create src/legal/LegalLogique<n>.ts
 *   2. Create src/legal/__docs__/LegalLogique<n>.md
 *   3. Import and register below
 *
 * The registry is a singleton — all instances are created once at
 * module load time. LegalLogique subclasses must be stateless
 * (evaluate() is a pure function).
 */

import type { LegalLogique, LegalEvaluationResult, AuditEntry } from "./LegalLogique";
import { LegalLogiqueDeposit }  from "./LegalLogiqueDeposit";
import { LegalLogiqueHPAction } from "./LegalLogiqueHPAction";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

// ─── Registry map ──────────────────────────────────────────────────────────

const REGISTRY = new Map<string, LegalLogique<any, any>>([
  ["deposit_claim", new LegalLogiqueDeposit()],
  ["hp_action",     new LegalLogiqueHPAction()],
]);

// ─── Public API ────────────────────────────────────────────────────────────

/**
 * getLegalLogique
 *
 * Returns the LegalLogique instance for the given templateId, or null
 * if no legal rules are registered for that template.
 *
 * Usage in a page component:
 *
 *   const handleComplete = (answers: QuestionnaireAnswers) => {
 *     const logique = getLegalLogique(templateId);
 *     const result  = logique?.evaluate(answers) ?? null;
 *     const audit   = logique?.auditReport(answers) ?? [];
 *     navigate("/summary", { state: { answers, result, audit, templateId } });
 *   };
 */
export function getLegalLogique(
  templateId: string
): LegalLogique<QuestionnaireAnswers, LegalEvaluationResult> | null {
  return REGISTRY.get(templateId) ?? null;
}

/**
 * getAllLegalLogiques
 *
 * Returns all registered LegalLogique instances.
 * Used by the /admin/legal-review UI to list all available docs.
 */
export function getAllLegalLogiques(): LegalLogique<any, any>[] {
  return Array.from(REGISTRY.values());
}

/**
 * runLegalLogique
 *
 * Convenience wrapper: evaluate + auditReport in one call.
 * Returns null if no LegalLogique is registered for the templateId.
 *
 * Usage:
 *   const legal = runLegalLogique(templateId, answers);
 *   if (legal) {
 *     const { result, audit } = legal;
 *   }
 */
export function runLegalLogique(
  templateId: string,
  answers: QuestionnaireAnswers
): { result: LegalEvaluationResult; audit: AuditEntry[] } | null {
  const logique = getLegalLogique(templateId);
  if (!logique) return null;
  return {
    result: logique.evaluate(answers),
    audit:  logique.auditReport(answers),
  };
}
