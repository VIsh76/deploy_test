import { useState, useEffect, useCallback, useMemo } from "react";
import type {
  QuestionnaireTemplate,
  QuestionnaireAnswers,
  QuestionnaireValue,
  QuestionField,
  ValidationResult,
  ShowCondition,
} from "./types";

interface UseQuestionnaireOptions {
  template: QuestionnaireTemplate;
  initialAnswers?: QuestionnaireAnswers;
  storageKey?: string;
  onSave?: (answers: QuestionnaireAnswers, stepIndex: number) => void;
  /** DEV ONLY — skips required-field validation in goNext */
  devMode?: boolean;
}

export const useQuestionnaire = ({
  template,
  initialAnswers = {},
  storageKey,
  onSave,
  devMode = false,
}: UseQuestionnaireOptions) => {
  const [answers, setAnswers]     = useState<QuestionnaireAnswers>(initialAnswers);
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [isDirty, setIsDirty]     = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // ── Hydrate from localStorage ──────────────────────────────────────────────
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setAnswers(parsed.answers ?? {});
        setStepIndex(parsed.stepIndex ?? 0);
      }
    } catch { /* corrupt storage — start fresh */ }
  }, [storageKey]);

  // ── Auto-save (debounced 1 s) ──────────────────────────────────────────────
  useEffect(() => {
    if (!isDirty || !storageKey) return;
    const t = setTimeout(() => {
      localStorage.setItem(storageKey, JSON.stringify({ answers, stepIndex }));
      setLastSaved(new Date());
      setIsDirty(false);
      onSave?.(answers, stepIndex);
    }, 1000);
    return () => clearTimeout(t);
  }, [answers, stepIndex, isDirty, storageKey, onSave]);

  // ── Answer setter ──────────────────────────────────────────────────────────
  const updateAnswer = useCallback((fieldId: string, value: QuestionnaireValue) => {
    setAnswers(prev => ({ ...prev, [fieldId]: value }));
    setErrors(prev => { const n = { ...prev }; delete n[fieldId]; return n; });
    setIsDirty(true);
  }, []);

  // ── Visibility gating ──────────────────────────────────────────────────────
  const isVisible = useCallback((field: QuestionField): boolean => {
    if (!field.showWhen) return true;
    const { fieldId, equals } = field.showWhen as ShowCondition;
    const current = answers[fieldId];
    if (Array.isArray(equals)) {
      return Array.isArray(current)
        ? current.some(v => equals.includes(v))
        : equals.includes(String(current));
    }
    return String(current) === equals;
  }, [answers]);

  // ── Visible questions for current step (with sub-template injection) ───────
  const currentStep = template.steps[stepIndex];

  const visibleQuestions = useMemo((): QuestionField[] => {
    if (!currentStep) return [];
    const base = currentStep.questions.filter(isVisible);
    const expanded: QuestionField[] = [];

    for (const q of base) {
      expanded.push(q);
      if (q.subTemplate) {
        const sub = template.subTemplates?.[q.subTemplate];
        if (sub) expanded.push(...sub.filter(isVisible));
      }
      if ((q.type === "select" || q.type === "multiselect") && q.options) {
        const selected = answers[q.id];
        const triggered = q.options
          .filter(o => {
            if (!o.triggerSubTemplate) return false;
            return Array.isArray(selected) ? selected.includes(o.value) : selected === o.value;
          })
          .map(o => o.triggerSubTemplate!);
        for (const subKey of triggered) {
          const sub = template.subTemplates?.[subKey];
          if (sub) expanded.push(...sub.filter(isVisible));
        }
      }
    }
    return expanded;
  }, [currentStep, isVisible, answers, template.subTemplates]);

  // ── Validation ─────────────────────────────────────────────────────────────
  const validateStep = useCallback((): ValidationResult => {
    // devMode: never block, just return valid
    if (devMode) return { valid: true, errors: {} };

    const errs: Record<string, string> = {};
    for (const field of visibleQuestions) {
      const val = answers[field.id];
      const isEmpty =
        val === undefined || val === null || val === "" ||
        (Array.isArray(val) && val.length === 0);

      if (field.required && isEmpty) {
        errs[field.id] = "This field is required.";
        continue;
      }
      if (!isEmpty && field.validation) {
        for (const rule of field.validation) {
          switch (rule.type) {
            case "minLength":
              if (typeof val === "string" && val.length < Number(rule.value))
                errs[field.id] = rule.message; break;
            case "maxLength":
              if (typeof val === "string" && val.length > Number(rule.value))
                errs[field.id] = rule.message; break;
            case "min":
              if (Number(val) < Number(rule.value)) errs[field.id] = rule.message; break;
            case "max":
              if (Number(val) > Number(rule.value)) errs[field.id] = rule.message; break;
            case "pattern":
              if (typeof val === "string" && !new RegExp(String(rule.value)).test(val))
                errs[field.id] = rule.message; break;
          }
        }
      }
    }
    setErrors(errs);
    return { valid: Object.keys(errs).length === 0, errors: errs };
  }, [visibleQuestions, answers, devMode]);

  // ── Navigation ─────────────────────────────────────────────────────────────
  const goNext = useCallback((): boolean => {
    const result = validateStep();
    if (!result.valid) return false;
    if (stepIndex < template.steps.length - 1) {
      setStepIndex(i => i + 1);
      setErrors({});
      setIsDirty(true);
    }
    return true;
  }, [validateStep, stepIndex, template.steps.length]);

  const goBack = useCallback(() => {
    if (stepIndex > 0) { setStepIndex(i => i - 1); setErrors({}); }
  }, [stepIndex]);

  const goToStep = useCallback((index: number) => {
    if (index >= 0 && index < template.steps.length) {
      setStepIndex(index); setErrors({});
    }
  }, [template.steps.length]);

  const clearDraft = useCallback(() => {
    if (storageKey) localStorage.removeItem(storageKey);
    setAnswers({}); setStepIndex(0); setErrors({});
  }, [storageKey]);

  // ── DEV: Autofill current step ─────────────────────────────────────────────
  const autofillStep = useCallback(() => {
    if (!devMode) return;
    const patch: QuestionnaireAnswers = {};

    for (const field of visibleQuestions) {
      switch (field.type) {
        case "text":
          patch[field.id] = field.id.toLowerCase().includes("name")
            ? "Jane Smith"
            : field.id.toLowerCase().includes("address")
            ? "123 Main Street"
            : "Test value";
          break;
        case "textarea":
          patch[field.id] = "This is a test description for development purposes. The condition has been ongoing since January 2024.";
          break;
        case "email":
          patch[field.id] = "test@example.com";
          break;
        case "tel":
          patch[field.id] = "(212) 555-0100";
          break;
        case "number":
          patch[field.id] = String(field.min ?? 1);
          break;
        case "currency":
          patch[field.id] = "1500.00";
          break;
        case "date":
          patch[field.id] = new Date(2024, 0, 15); // Jan 15 2024
          break;
        case "date_approximate":
          patch[field.id] = { date: new Date(2024, 0, 15), isApproximate: false };
          break;
        case "boolean":
          // Pick the first option's boolean value, or true
          patch[field.id] = field.options?.[0]?.value === "false" ? false : true;
          break;
        case "select":
          // Pick the first option
          if (field.options?.[0]) patch[field.id] = field.options[0].value;
          break;
        case "multiselect":
          // Pick the first option
          if (field.options?.[0]) patch[field.id] = [field.options[0].value];
          break;
        case "address":
          patch[field.id] = {
            street: "123 Main Street",
            unit: "Apt 4B",
            city: "New York",
            state: "NY",
            zip: "10001",
          };
          break;
      }
    }

    setAnswers(prev => ({ ...prev, ...patch }));
    setErrors({});
    setIsDirty(true);
  }, [devMode, visibleQuestions]);

  // ── DEV: Autofill ALL steps at once then jump to last ─────────────────────
  const autofillAll = useCallback(() => {
    if (!devMode) return;
    const patch: QuestionnaireAnswers = {};
    const allFields = template.steps.flatMap(s => s.questions);
    // Also include all subTemplate fields
    const subFields = Object.values(template.subTemplates ?? {}).flat();
    const every = [...allFields, ...subFields];

    for (const field of every) {
      switch (field.type) {
        case "text":       patch[field.id] = field.id.toLowerCase().includes("name") ? "Jane Smith" : "Test value"; break;
        case "textarea":   patch[field.id] = "Test description for development."; break;
        case "email":      patch[field.id] = "test@example.com"; break;
        case "tel":        patch[field.id] = "(212) 555-0100"; break;
        case "number":     patch[field.id] = String(field.min ?? 1); break;
        case "currency":   patch[field.id] = "1500.00"; break;
        case "date":       patch[field.id] = new Date(2024, 0, 15); break;
        case "date_approximate": patch[field.id] = { date: new Date(2024, 0, 15), isApproximate: false }; break;
        case "boolean":    patch[field.id] = field.options?.[0]?.value === "false" ? false : true; break;
        case "select":     if (field.options?.[0]) patch[field.id] = field.options[0].value; break;
        case "multiselect":if (field.options?.[0]) patch[field.id] = [field.options[0].value]; break;
        case "address":    patch[field.id] = { street: "123 Main Street", unit: "Apt 4B", city: "New York", state: "NY", zip: "10001" }; break;
      }
    }

    setAnswers(patch);
    setStepIndex(template.steps.length - 1);
    setErrors({});
    setIsDirty(true);
  }, [devMode, template]);

  const isLastStep  = stepIndex === template.steps.length - 1;
  const isFirstStep = stepIndex === 0;
  const progress    = Math.round(((stepIndex + 1) / template.steps.length) * 100);

  return {
    answers, stepIndex, errors, lastSaved, isDirty,
    currentStep, visibleQuestions,
    isLastStep, isFirstStep, progress,
    updateAnswer, validateStep, goNext, goBack, goToStep, clearDraft,
    // Dev only — undefined in production mode
    autofillStep: devMode ? autofillStep : undefined,
    autofillAll:  devMode ? autofillAll  : undefined,
  };
};