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
  | "address"
  /**
   * file_upload — single-file upload field.
   *
   * Stored value shape: UploadedFile | null
   *
   * The file is stored as a base64 dataUrl so it survives localStorage
   * serialisation (auto-save) and can be passed to the Anthropic API.
   * At PDF generation time, the file is appended as an extra page(s)
   * after the filled form — PDFs are merged, images are drawn on a
   * labelled page.
   *
   * Field config options:
   *   accept     — MIME filter string, e.g. "application/pdf,image/*"
   *                Passed directly to the <input accept="..."> attribute.
   *                Defaults to "*" (any file).
   *   maxSizeMb  — Soft limit in megabytes. Validated before storing.
   *                Shows an inline error if exceeded. Defaults to 10.
   *
   * Example JSON:
   *   {
   *     "id": "lease_upload",
   *     "questionText": "Upload your lease",
   *     "helperText": "PDF or photo of your signed lease agreement.",
   *     "type": "file_upload",
   *     "required": false,
   *     "accept": "application/pdf,image/*",
   *     "maxSizeMb": 10
   *   }
   */
  | "file_upload";

// ─── Uploaded file value ───────────────────────────────────────────────────

/**
 * UploadedFile
 *
 * The value stored in answers[fieldId] when a user uploads a file.
 * Serialisable to JSON so it survives localStorage auto-save.
 *
 * Set to null when the user removes a previously uploaded file.
 * Undefined means the field was never interacted with.
 *
 * Fields:
 *   label      — copied from field.questionText at upload time.
 *                Used as a page heading when appending to the PDF so
 *                the judge can identify each document.
 *   fileName   — original filename from the user's filesystem.
 *   dataUrl    — full base64 data URL ("data:<mime>;base64,<data>").
 *                Can be passed directly to pdf-lib for embedding,
 *                or to the Anthropic API as a document source.
 *   mimeType   — e.g. "application/pdf", "image/jpeg", "image/png".
 *   sizeBytes  — raw byte count. Used for display ("2.3 MB") and for
 *                soft size validation before storing.
 */
export interface UploadedFile {
  label: string;
  fileName: string;
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  triggerSubTemplate?: string;
}

// Re-export for backwards compat — callers that imported QuestionOption
// from this file continue to work.
export type QuestionOption = SelectOption;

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
  /**
   * date / date_approximate fields only.
   * ISO date strings (YYYY-MM-DD) constraining the selectable range.
   * Dates outside the range are greyed out and unselectable.
   * The calendar also won't let the user navigate outside the range.
   *
   * Special values:
   *   "today" — resolved at render time to the current date.
   *
   * Example: { minDate: "2020-01-01", maxDate: "today" }
   */
  minDate?: string;
  maxDate?: string;
  /**
   * file_upload fields only.
   * MIME type filter passed to <input accept="...">.
   * Example: "application/pdf,image/*"
   * Defaults to "*" (any file type accepted).
   */
  accept?: string;
  /**
   * file_upload fields only.
   * Maximum allowed file size in megabytes.
   * Validated client-side before storing. Shows an inline error if exceeded.
   * Defaults to 10 MB.
   */
  maxSizeMb?: number;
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

/**
 * ApproximateDate — value shape for "date_approximate" fields.
 */
export interface ApproximateDate {
  date?: Date;
  isApproximate: boolean;
  approximateText?: string;
}

/**
 * AddressValue — value shape for "address" fields.
 */
export interface AddressValue {
  street: string;
  unit?: string;
  city: string;
  state: string;
  zip: string;
}

export type QuestionnaireValue =
  | string
  | boolean
  | number
  | Date
  | string[]
  | ApproximateDate
  | AddressValue
  /**
   * UploadedFile — value for "file_upload" fields.
   * null means the user actively removed a previously uploaded file.
   * undefined (absent key) means the field was never interacted with.
   */
  | UploadedFile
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