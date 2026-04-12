/**
 * DOCGEN — Text-template → PDF pipeline
 *
 * Three composable functions that can be used independently or chained
 * through the top-level GenerateDocument orchestrator.
 *
 * Quick start:
 *
 *   import { GenerateDocument } from "@/components/pdf/docgen";
 *   const result = await GenerateDocument(myConfig, answers);
 *   // result.previewUrl  → src for an <iframe> preview
 *   // result.fileName    → suggested download filename
 *   // result.blob        → Uint8Array for manual download
 *
 * See docs/docgen.md for the full guide.
 */

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { format } from "date-fns";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import type { PDFGenerationResult } from "./types";

// ─── Config type ──────────────────────────────────────────────────────────────

export interface DocLayout {
  /** Body font size in points. Default: 11. */
  fontSize?:   number;
  /** Line height multiplier. Default: 1.6. */
  lineHeight?: number;
  /** Page margin in points (applied on all sides). Default: 72 (1 inch). */
  marginPt?:   number;
}

/**
 * Configuration for a single text-template document.
 * Register configs in doc-templates/index.ts to make them appear in My Documents.
 */
export interface DocGenConfig {
  /** Unique id — used as the document key in the registry and in the filename. */
  id:          string;
  /** Human-readable name shown in the My Documents list. */
  name:        string;
  /** One-line description shown as the subtitle in the list. */
  description: string;
  /**
   * Raw template string. Use ${VARIABLE_NAME} for placeholders.
   * Variable names must match QuestionnaireAnswers keys or override keys.
   * Import from a .txt file using Vite's ?raw suffix:
   *   import t from "@/data/doc_templates/my-letter.txt?raw";
   */
  template:    string;
  /**
   * Optional computed or transformed variables.
   * Applied after direct answer mapping, so they can add new keys or
   * override existing ones.
   *
   * Example:
   *   overrides: {
   *     TODAY_DATE: () => new Date().toLocaleDateString(),
   *     AMOUNT_OWED: (a) => `$${(+a.deposit - +a.returned).toFixed(2)}`,
   *   }
   */
  overrides?:  Record<string, string | ((answers: QuestionnaireAnswers) => string)>;
  /** Optional PDF layout settings. */
  layout?:     DocLayout;
}

// ─── FillDocument ─────────────────────────────────────────────────────────────

/**
 * Replaces every ${VARIABLE_NAME} placeholder in the template with the
 * corresponding value from `answers` (after applying optional overrides).
 *
 * - All answer values are coerced to strings.
 * - Overrides are applied after the answers pass, so they can both add new
 *   variables and reformat existing answer keys.
 * - Unfilled placeholders render as [VARIABLE_NAME] so missing data is
 *   visible in the output rather than silently dropped.
 *
 * @param template  Raw template string with ${…} placeholders.
 * @param answers   Questionnaire answers map.
 * @param overrides Optional extra/computed variables (merged from DocGenConfig).
 * @returns         Filled plain-text string ready for ConvertToPdf.
 */
export function FillDocument(
  template:  string,
  answers:   QuestionnaireAnswers,
  overrides: Record<string, string | ((a: QuestionnaireAnswers) => string)> = {},
): string {
  // Build the variable map: raw answers first …
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers)) {
    if (value !== null && value !== undefined && typeof value !== "object") {
      vars[key] = String(value);
    }
  }

  // … then computed overrides (may add new keys or overwrite existing ones)
  for (const [key, override] of Object.entries(overrides)) {
    vars[key] = typeof override === "function" ? override(answers) : override;
  }

  return template.replace(/\$\{([^}]+)\}/g, (_, varName: string) => {
    const key = varName.trim();
    if (vars[key] === undefined) {
      console.warn(`[FillDocument] Variable "\${${key}}" has no value — rendered as [${key}]`);
    }
    return vars[key] ?? `[${key}]`;
  });
}

// ─── ConvertToPdf ─────────────────────────────────────────────────────────────

/**
 * Converts a filled plain-text string into a PDF (US Letter, Times Roman).
 *
 * Formatting conventions in the template text:
 *   \n      → line break within a paragraph
 *   \n\n    → paragraph break (adds extra vertical spacing)
 *   Lines starting with "Re:" or all-caps words are rendered in bold.
 *
 * Long lines are automatically word-wrapped to fit the page margins.
 *
 * @param text     Filled plain-text string from FillDocument.
 * @param options  Optional title and layout overrides.
 * @returns        Serialized PDF as a Uint8Array.
 */
export async function ConvertToPdf(
  text:    string,
  options: { title?: string; layout?: DocLayout } = {},
): Promise<Uint8Array> {
  const {
    fontSize   = 11,
    lineHeight = 1.6,
    marginPt   = 72,
  } = options.layout ?? {};

  const doc      = await PDFDocument.create();
  const fontNorm = await doc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await doc.embedFont(StandardFonts.TimesRomanBold);

  // US Letter: 612 × 792 pt
  const W    = 612;
  const H    = 792;
  const maxW = W - marginPt * 2;
  const lh   = fontSize * lineHeight;

  let page = doc.addPage([W, H]);
  let y    = H - marginPt;

  const newPage = () => {
    page = doc.addPage([W, H]);
    y    = H - marginPt;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < marginPt) newPage();
  };

  /** Replace characters outside WinAnsi (the encoding used by pdf-lib standard fonts). */
  const toWinAnsi = (text: string): string =>
    text
      .replace(/[\u2500-\u257F]/g, "-")   // box-drawing (─ ━ │ ┃ …)
      .replace(/[""]/g,            '"')   // curly double quotes
      .replace(/['']/g,            "'")   // curly single quotes
      .replace(/[–—]/g,            "-")   // en-dash, em-dash
      .replace(/[\u2026]/g,        "...") // ellipsis
      .replace(/[^\x00-\xFF]/g,    "?");  // any remaining non-Latin-1

  /** Detect lines that should render bold (e.g. "Re:" prefix). */
  const isBold = (line: string) => line.startsWith("Re:") || /^[A-Z\s:]+$/.test(line.trim()) && line.trim().length > 2;

  /** Word-wrap and draw a single logical line. */
  const drawLine = (rawLine: string) => {
    const bold = isBold(rawLine);
    rawLine = toWinAnsi(rawLine);
    const font = bold ? fontBold : fontNorm;
    const size = fontSize;

    if (rawLine.trim() === "") {
      y -= lh * 0.4;
      return;
    }

    const words = rawLine.split(" ");
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxW && current) {
        ensureSpace(lh);
        page.drawText(current, { x: marginPt, y, size, font, color: rgb(0, 0, 0) });
        y       -= lh;
        current  = word;
      } else {
        current = candidate;
      }
    }

    if (current) {
      ensureSpace(lh);
      page.drawText(current, { x: marginPt, y, size, font, color: rgb(0, 0, 0) });
      y -= lh;
    }
  };

  // Split on paragraph breaks (blank lines), then on line breaks within each paragraph
  const paragraphs = text.split(/\n{2,}/);
  for (let pi = 0; pi < paragraphs.length; pi++) {
    const lines = paragraphs[pi].split("\n");
    for (const line of lines) {
      drawLine(line);
    }
    // Extra spacing between paragraphs
    if (pi < paragraphs.length - 1) {
      y -= lh * 0.4;
    }
  }

  return doc.save();
}

// ─── GenerateDocument ─────────────────────────────────────────────────────────

/**
 * Full pipeline: FillDocument → ConvertToPdf → blob URL.
 *
 * Returns a PDFGenerationResult compatible with the usePDFGeneration hook
 * shape so MyDocumentsPage can handle both form-based and template-based
 * documents uniformly.
 *
 * @param config   DocGenConfig defining the template and overrides.
 * @param answers  QuestionnaireAnswers from the completed intake.
 * @returns        { blob, fileName, previewUrl }
 */
export async function GenerateDocument(
  config:  DocGenConfig,
  answers: QuestionnaireAnswers,
): Promise<PDFGenerationResult> {
  const filled  = FillDocument(config.template, answers, config.overrides);
  const blob    = await ConvertToPdf(filled, { title: config.name, layout: config.layout });
  const blobObj = new Blob([blob], { type: "application/pdf" });
  const previewUrl = URL.createObjectURL(blobObj);
  const fileName   = `${config.id}_${format(new Date(), "yyyy-MM-dd")}.pdf`;

  return { blob, fileName, previewUrl };
}
