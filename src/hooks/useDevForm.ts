/**
 * useDevForm
 * 
 * Drop-in dev utility hook. Attach to any Page component to get:
 *   - fillWithDefaults(seed) — merges seed data into form state
 *   - forceAdvanceStep(targetStep?) — bypasses validateStep(), goes to next or target step
 * 
 * Usage in HPActionIntake.tsx:
 * 
 *   const { fillWithDefaults, forceAdvanceStep } = useDevForm({
 *     setFormData,          // from your hook's internal setter, OR use updateField in a loop
 *     setCurrentStep,
 *     totalSteps: TOTAL_STEPS,
 *     currentStep,
 *     updateField,          // from useHPActionForm / useIntakeForm
 *   });
 * 
 * Then pass these to <DevToolbar />.
 */

import { useCallback } from "react";

interface UseDevFormOptions<T extends object> {
  updateField: <K extends keyof T>(field: K, value: T[K]) => void;
  setCurrentStep: (step: number) => void;
  currentStep: number;
  totalSteps: number;
}

const useDevForm = <T extends object>({
  updateField,
  setCurrentStep,
  currentStep,
  totalSteps,
}: UseDevFormOptions<T>) => {
  /**
   * fillWithDefaults
   * Merges a seed object into the form — only sets fields that exist in the seed.
   * Safe to call at any step; won't reset fields not present in the seed.
   */
  const fillWithDefaults = useCallback(
    (seed: Partial<T>) => {
      (Object.entries(seed) as [keyof T, T[keyof T]][]).forEach(([key, value]) => {
        updateField(key, value);
      });
    },
    [updateField]
  );

  /**
   * forceAdvanceStep
   * Skips validation and advances to the next step (or a specific target step).
   * If targetStep is not provided, increments by 1.
   */
  const forceAdvanceStep = useCallback(
    (targetStep?: number) => {
      const next = targetStep ?? Math.min(currentStep + 1, totalSteps);
      setCurrentStep(next);
    },
    [currentStep, totalSteps, setCurrentStep]
  );

  return { fillWithDefaults, forceAdvanceStep };
};

export default useDevForm;
