import type {
    QuestionnaireTemplate,
    ResolvedQuestionnaireTemplate,
    QuestionnaireStep,
    StepEntry,
    SharedStepTemplate,
  } from "./types";
  import { isStepRef } from "./types";
  
  /**
   * TEMPLATE RESOLVER
   *
   * Expands all $ref entries in a template's steps array into real steps.
   *
   * Two usage modes:
   *
   * 1. Async (recommended for production — lazy imports):
   *
   *    const resolved = await resolveTemplate(template);
   *
   *    The resolver uses dynamic import() to load shared JSON files from
   *    src/data/questionnaires/shared/<ref>.json
   *
   * 2. Sync with pre-loaded shared templates (for testing / SSR):
   *
   *    const resolved = resolveTemplateSync(template, {
   *      "shared/claimant": claimantJson,
   *      "shared/landlord": landlordJson,
   *    });
   *
   * $ref resolution rules:
   *   - "$ref": "shared/claimant"
   *       → loads src/data/questionnaires/shared/claimant.json
   *       → expects the file to export an array of QuestionnaireStep
   *       → inlines all its steps at that position
   *   - Optional label/description overrides on the $ref are applied
   *     to the FIRST step from the shared template only
   */
  
  // ─── Async resolver (Vite dynamic import) ──────────────────────────────────
  
  export async function resolveTemplate(
    template: QuestionnaireTemplate
  ): Promise<ResolvedQuestionnaireTemplate> {
    const resolvedSteps: QuestionnaireStep[] = [];
  
    for (const entry of template.steps) {
      if (!isStepRef(entry)) {
        resolvedSteps.push(entry);
        continue;
      }
  
      // Load the shared template file
      const sharedSteps = await loadSharedTemplate(entry.$ref);
  
      // Apply optional overrides to the first step
      const [first, ...rest] = sharedSteps;
      resolvedSteps.push({
        ...first,
        ...(entry.label       ? { label: entry.label }             : {}),
        ...(entry.description ? { description: entry.description } : {}),
      });
      resolvedSteps.push(...rest);
    }
  
    return {
      id:           template.id,
      name:         template.name,
      jurisdiction: template.jurisdiction,
      steps:        resolvedSteps,
      subTemplates: template.subTemplates,
    };
  }
  
  // ─── Sync resolver (pass pre-loaded map) ───────────────────────────────────
  
  export function resolveTemplateSync(
    template: QuestionnaireTemplate,
    shared: Record<string, SharedStepTemplate>
  ): ResolvedQuestionnaireTemplate {
    const resolvedSteps: QuestionnaireStep[] = [];
  
    for (const entry of template.steps) {
      if (!isStepRef(entry)) {
        resolvedSteps.push(entry);
        continue;
      }
  
      const sharedSteps = shared[entry.$ref];
      if (!sharedSteps) {
        console.warn(`[resolveTemplate] Missing shared template: "${entry.$ref}"`);
        continue;
      }
  
      const [first, ...rest] = sharedSteps;
      resolvedSteps.push({
        ...first,
        ...(entry.label       ? { label: entry.label }             : {}),
        ...(entry.description ? { description: entry.description } : {}),
      });
      resolvedSteps.push(...rest);
    }
  
    return {
      id:           template.id,
      name:         template.name,
      jurisdiction: template.jurisdiction,
      steps:        resolvedSteps,
      subTemplates: template.subTemplates,
    };
  }
  
  // ─── Shared template loader ────────────────────────────────────────────────
  
  /**
   * Loads a shared template JSON via Vite's dynamic import.
   *
   * $ref "shared/claimant"
   *   → import("./templates/shared/claimant.json")
   *
   * The JSON must be an array of QuestionnaireStep (not a full template object).
   */
  async function loadSharedTemplate(ref: string): Promise<QuestionnaireStep[]> {
    try {
      // Vite requires a partially-static string in dynamic import
      // The ref is always "shared/<name>" so we extract the name
      const parts = ref.split("/");
      if (parts[0] !== "shared" || parts.length !== 2) {
        throw new Error(`Invalid $ref format: "${ref}". Expected "shared/<name>".`);
      }
      const name = parts[1];
  
      // Dynamic import — Vite resolves this at build time
      const module = await import(`../../data/questionnaires/shared/${name}.json`);
      const data: SharedStepTemplate = module.default ?? module;
  
      if (!Array.isArray(data)) {
        throw new Error(`Shared template "${ref}" must export an array of steps, got ${typeof data}`);
      }
  
      return data as QuestionnaireStep[];
    } catch (err) {
      console.error(`[resolveTemplate] Failed to load "${ref}":`, err);
      return [];
    }
  }
  
  // ─── Hook helper ───────────────────────────────────────────────────────────
  
  /**
   * React hook that resolves a template once on mount.
   * Use this in page components before rendering <Questionnaire>.
   *
   * Usage:
   *   const resolved = useResolvedTemplate(rawTemplate);
   *   if (!resolved) return <LoadingSpinner />;
   *   return <Questionnaire template={resolved} ... />;
   */
  import { useState, useEffect } from "react";
  import type { ResolvedQuestionnaireTemplate as RT } from "./types";
  
  export function useResolvedTemplate(
    template: QuestionnaireTemplate
  ): RT | null {
    const [resolved, setResolved] = useState<RT | null>(null);
  
    useEffect(() => {
      let cancelled = false;
      resolveTemplate(template).then((r) => {
        if (!cancelled) setResolved(r);
      });
      return () => { cancelled = true; };
    }, [template]);
  
    return resolved;
  }