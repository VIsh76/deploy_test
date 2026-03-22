import { format } from "date-fns";
import type { PDFFieldValue, PDFFieldValues } from "./types";
import type { QuestionnaireAnswers, UploadedFile } from "@/components/Questionnaires/types";

/**
 * ANSWER COERCION
 *
 * Converts any QuestionnaireAnswers value to something pdf-lib can fill
 * into a PDF AcroForm field.
 *
 * Rules by value shape
 * ─────────────────────
 *   string              → string as-is (empty string → undefined)
 *   boolean             → boolean (→ checkbox check/uncheck)
 *   number              → string via toString
 *   Date                → "MM/dd/yyyy"
 *   { date, isApprox }  → formatted date string or approximateText
 *   string[]            → comma-separated
 *   UploadedFile        → fileName string only.
 *                         The actual file bytes are handled separately by
 *                         appendUploadedFiles() in usePDFGeneration.ts.
 *                         If the PDF has a text field whose name matches
 *                         the question id, it will receive the filename
 *                         (e.g. "lease-2024.pdf") as a text value.
 *   address object      → "Street, Unit\nCity, State Zip"
 *   null / undefined    → undefined (field left empty)
 *   other object        → JSON.stringify (fallback)
 */
export function coerceValue(value: unknown): PDFFieldValue {
  if (value === null || value === undefined) return undefined;

  // Boolean → checkbox
  if (typeof value === "boolean") return value;

  // Number
  if (typeof value === "number") return String(value);

  // Plain string
  if (typeof value === "string") return value === "" ? undefined : value;

  // Date object
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? undefined : format(value, "MM/dd/yyyy");
  }

  // Array → comma-separated (multiselect, inspection_times, etc.)
  if (Array.isArray(value)) {
    const filtered = value.filter(Boolean).map(String);
    return filtered.length ? filtered.join(", ") : undefined;
  }

  // Object — check for known shapes
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;

    // UploadedFile — { label, fileName, dataUrl, mimeType, sizeBytes }
    // We coerce to just the fileName. The file bytes are appended to the PDF
    // separately by appendUploadedFiles() after the form is filled.
    if ("fileName" in obj && "dataUrl" in obj) {
      return String(obj.fileName);
    }

    // Date + approximate shape: { date: Date, isApproximate: boolean, approximateText?: string }
    if ("date" in obj) {
      if (obj.isApproximate && obj.approximateText) return String(obj.approximateText);
      if (obj.date instanceof Date) return format(obj.date, "MM/dd/yyyy");
    }

    // Address shape: { street, unit?, city, state, zip }
    if ("street" in obj && "city" in obj) {
      const line1 = [obj.street, obj.unit].filter(Boolean).join(", ");
      const line2 = `${obj.city}, ${obj.state} ${obj.zip}`;
      return [line1, line2].filter(Boolean).join("\n");
    }

    // Unknown object → fallback
    return JSON.stringify(value);
  }

  return String(value);
}

/**
 * buildFieldValues
 *
 * Builds the full PDFFieldValues map from questionnaire answers.
 * Every answer key becomes a candidate PDF field name.
 *
 * UploadedFile values are coerced to their fileName strings here.
 * The raw dataUrls are accessed separately by appendUploadedFiles().
 */
export function buildFieldValues(answers: QuestionnaireAnswers): PDFFieldValues {
  const result: PDFFieldValues = {};
  for (const [key, value] of Object.entries(answers)) {
    const coerced = coerceValue(value);
    if (coerced !== undefined) {
      result[key] = coerced;
    }
  }
  return result;
}

/**
 * extractUploadedFiles
 *
 * Returns all UploadedFile values from a QuestionnaireAnswers map,
 * preserving the field id alongside each file for use as a page label.
 *
 * Used by appendUploadedFiles() in usePDFGeneration.ts to iterate
 * only the fields that actually have file data.
 */
export function extractUploadedFiles(
  answers: QuestionnaireAnswers
): Array<UploadedFile> {
  const files: UploadedFile[] = [];
  for (const value of Object.values(answers)) {
    if (
      value !== null &&
      value !== undefined &&
      typeof value === "object" &&
      "fileName" in value &&
      "dataUrl" in value
    ) {
      files.push(value as UploadedFile);
    }
  }
  return files;
}
