/**
 * QUESTIONNAIRE ENGINE — TYPES
 *
 * Step composition model:
 *
 *   A step in a template can be either:
 *     1. A full step definition  { id, label, questions[] }
 *     2. A $ref to a shared step file  { $ref: "shared/claimant" }
 *
 *   The engine resolves $refs before rendering, so the rest of the code
 *   always works with fully-resolved QuestionnaireStep objects.
 *
 *   Shared step files live at:
 *     src/components/Questionnaires/templates/shared/<name>.json
 *
 *   They are plain arrays of QuestionnaireStep (not a full template),
 *   so one shared file can contribute multiple steps.
 *
 * Example:
 *   security-deposit.json steps array:
 *     [
 *       { id: "basics", label: "Basics", questions: [...] },
 *       { "$ref": "shared/claimant" },      ← inlines all steps from claimant.json
 *       { "$ref": "shared/landlord" },
 *       { "$ref": "shared/evidence" }
 *     ]
 */

// ─── Field types ───────────────────────────────────────────────────────────

export type QuestionType =
  | "text"
  | "textarea"
  | "email"
  | "tel"
  | "number"
  | "currency"
  | "date"
  | "date_approximate"
  | "boolean"
  | "select"
  | "multiselect"
  | "address";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  triggerSubTemplate?: string;
}

export interface ValidationRule {
  type: "minLength" | "maxLength" | "min" | "max" | "pattern";
  value: string | number;
  message: string;
}

export interface ShowCondition {
  fieldId: string;
  /** Single value or array of accepted values */
  equals: string | string[];
}

export interface QuestionField {
  id: string;
  questionText: string;
  helperText?: string;
  type: QuestionType;
  required?: boolean;
  options?: SelectOption[];
  validation?: ValidationRule[];
  showWhen?: ShowCondition;
  /** Inline sub-template key (field-level injection, legacy support) */
  subTemplate?: string;
  min?: number;
  max?: number;
  placeholder?: string;
}

// ─── Step types ────────────────────────────────────────────────────────────

/** A fully-defined step with its own questions */
export interface QuestionnaireStep {
  id: string;
  label: string;
  description?: string;
  questions: QuestionField[];
}

/**
 * A step reference — points to a shared template file.
 * Resolved at runtime by the template loader.
 *
 * "$ref": "shared/claimant"
 *   → loads templates/shared/claimant.json
 *   → inlines its steps[] into the parent template
 *
 * Optional overrides: label/description can be overridden per-use.
 */
export interface StepRef {
  $ref: string;
  /** Override the shared step's label for this specific use */
  label?: string;
  /** Override the shared step's description for this specific use */
  description?: string;
}

/** A step entry in a template — either inline or a reference */
export type StepEntry = QuestionnaireStep | StepRef;

/** Type guard */
export function isStepRef(entry: StepEntry): entry is StepRef {
  return "$ref" in entry;
}

// ─── Template types ────────────────────────────────────────────────────────

/**
 * A shared step template file.
 * Contains one or more QuestionnaireStep definitions.
 * Stored at templates/shared/<name>.json
 */
export type SharedStepTemplate = QuestionnaireStep[];

/**
 * The main questionnaire template.
 * steps[] may contain inline steps or $ref entries.
 *
 * At runtime, call resolveTemplate(template, sharedLoader) to get a
 * ResolvedQuestionnaireTemplate where all steps are fully expanded.
 */
export interface QuestionnaireTemplate {
  id: string;
  name: string;
  jurisdiction?: string;
  steps: StepEntry[];
  /** Legacy field-level sub-templates (still supported) */
  subTemplates?: Record<string, QuestionField[]>;
}

/**
 * A fully-resolved template — all $refs expanded.
 * This is what useQuestionnaire and Questionnaire.tsx work with.
 */
export interface ResolvedQuestionnaireTemplate {
  id: string;
  name: string;
  jurisdiction?: string;
  steps: QuestionnaireStep[];
  subTemplates?: Record<string, QuestionField[]>;
}

// ─── Answer types ──────────────────────────────────────────────────────────

export type QuestionnaireValue =
  | string
  | boolean
  | number
  | Date
  | string[]
  | { date: Date; isApproximate: boolean; approximateText?: string }
  | { street: string; unit?: string; city: string; state: string; zip: string }
  | null
  | undefined;

export type QuestionnaireAnswers = Record<string, QuestionnaireValue>;

// ─── Validation ────────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

// ─── Component props ───────────────────────────────────────────────────────

export interface QuestionnaireProps {
  template: ResolvedQuestionnaireTemplate;
  initialAnswers?: QuestionnaireAnswers;
  onComplete: (answers: QuestionnaireAnswers) => void;
  onSave?: (answers: QuestionnaireAnswers, stepIndex: number) => void;
  storageKey?: string;
  devMode?: boolean;
}