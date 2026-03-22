import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

/**
 * PDF SYSTEM — TYPES
 *
 * The pipeline is intentionally simple:
 *
 *   QuestionnaireAnswers  →  auto-coerce by field type  →  fill PDF AcroForm
 *
 * The PDF's own AcroForm field names drive everything.
 * If a field name in the PDF matches a key in answers → it gets filled.
 * No manual mapping needed.
 *
 * The only per-form config you need:
 *   - which PDF file to load
 *   - optional overrides for computed/transformed values
 *     (e.g. "court_county" derived from "borough", or "letter_date" = today)
 */

// ─── Coerced value types ───────────────────────────────────────────────────

/** What pdf-lib can actually receive */
export type PDFFieldValue = string | boolean | undefined;

/** Flat map sent to the PDF filler */
export type PDFFieldValues = Record<string, PDFFieldValue>;

// ─── Per-form config ───────────────────────────────────────────────────────

export interface PDFFormConfig {
  /** Questionnaire template id this config belongs to */
  templateId: string;

  /** Filename inside /public/pdf-forms/ */
  pdfFile: string;

  /**
   * Optional overrides.
   *
   * Keys are PDF field names. Values are either:
   *   - a static string/boolean
   *   - a function (answers) => value
   *
   * Overrides are applied AFTER auto-mapping, so they can also
   * add computed fields that don't exist as questionnaire fields.
   */
  overrides?: Record<string, PDFFieldValue | ((answers: QuestionnaireAnswers) => PDFFieldValue)>;
  postProcess?: (values: PDFFieldValues, answers: QuestionnaireAnswers) => PDFFieldValues;
}

// ─── Registry ─────────────────────────────────────────────────────────────

export type PDFFormRegistry = Record<string, PDFFormConfig>;

// ─── Generation result ─────────────────────────────────────────────────────

export interface PDFGenerationResult {
  blob: Uint8Array;
  fileName: string;
  previewUrl: string;
}

export interface PDFGenerationState {
  status: "idle" | "generating" | "ready" | "error";
  result: PDFGenerationResult | null;
  error: string | null;
}
