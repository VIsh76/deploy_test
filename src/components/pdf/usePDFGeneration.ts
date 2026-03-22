import { useState, useCallback, useEffect } from "react";
import { PDFDocument, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, StandardFonts, rgb, degrees } from "pdf-lib";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import type { PDFFormConfig, PDFFieldValues, PDFGenerationResult, PDFGenerationState } from "./types";
import { buildFieldValues, extractUploadedFiles } from "./coerce";

/**
 * usePDFGeneration
 *
 * React hook that manages the full PDF generation lifecycle:
 *
 *   1. buildFieldValues()      — coerce questionnaire answers → PDF field map
 *   2. Apply config.overrides  — computed / transformed values
 *   3. Fetch PDF template      — from /public/pdf-forms/<config.pdfFile>
 *   4. fillForm()              — write values into AcroForm fields
 *   5. appendUploadedFiles()   — attach uploaded docs as extra pages
 *   6. Serialize + create blob URL for inline preview
 *
 * Falls back to a text-summary PDF if the template file is not found.
 *
 * Usage
 * ─────
 *   const { state, generate, download } = usePDFGeneration(config, answers);
 *   useEffect(() => { generate(); }, []);
 *
 * State shape
 * ───────────
 *   status   "idle" | "generating" | "ready" | "error"
 *   result   { blob, fileName, previewUrl } | null
 *   error    string | null
 */
export const usePDFGeneration = (
  config: PDFFormConfig,
  answers: QuestionnaireAnswers,
  options: { flatten?: boolean } = {}
) => {
  const [state, setState] = useState<PDFGenerationState>({
    status: "idle",
    result: null,
    error: null,
  });

  // Revoke blob URL on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (state.result?.previewUrl) URL.revokeObjectURL(state.result.previewUrl);
    };
  }, [state.result?.previewUrl]);

  const generate = useCallback(async () => {
    setState({ status: "generating", result: null, error: null });

    try {
      // ── 1. Build field values ──────────────────────────────────────────
      const autoValues: PDFFieldValues = buildFieldValues(answers);

      if (config.overrides) {
        for (const [key, override] of Object.entries(config.overrides)) {
          autoValues[key] = typeof override === "function" ? override(answers) : override;
        }
      }

      // ── 2. postProcess ─────────────────────────────────────────────────
      const finalValues: PDFFieldValues = config.postProcess
        ? config.postProcess(autoValues, answers)
        : autoValues;

      // ── 3. Log field map ───────────────────────────────────────────────
      console.group("📄 PDF Generation — " + config.pdfFile);
      console.log("All mapped field values:");
      console.table(
        Object.entries(finalValues).map(([key, value]) => ({
          field: key,
          value: value === undefined ? "(empty)" : String(value),
          type: typeof value,
        }))
      );
      console.groupEnd();

      // ── 4. Fetch PDF template ──────────────────────────────────────────
      let pdfDoc: PDFDocument;
      const pdfUrl = `/pdf-forms/${config.pdfFile}`;
      const response = await fetch(pdfUrl);

      if (response.ok) {
        const bytes = await response.arrayBuffer();
        pdfDoc = await PDFDocument.load(bytes);
        fillForm(pdfDoc, finalValues, options.flatten ?? false);
      } else {
        console.warn(`⚠️ PDF not found at ${pdfUrl} — using fallback summary`);
        pdfDoc = await buildFallbackPDF(config.pdfFile, finalValues);
      }

      // ── 5. Append uploaded files as extra pages ────────────────────────
      await appendUploadedFiles(pdfDoc, answers);

      // ── 6. Serialize ───────────────────────────────────────────────────
      const blob = await pdfDoc.save();
      const blobObj = new Blob([blob], { type: "application/pdf" });
      const previewUrl = URL.createObjectURL(blobObj);
      const fileName = `${config.pdfFile.replace(".pdf", "")}_${today()}.pdf`;

      setState({ status: "ready", result: { blob, fileName, previewUrl }, error: null });

    } catch (err) {
      const message = err instanceof Error ? err.message : "PDF generation failed.";
      console.error("❌ PDF generation failed:", err);
      setState({ status: "error", result: null, error: message });
    }
  }, [config, answers, options.flatten]);

  const download = useCallback(() => {
    if (!state.result) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([state.result.blob], { type: "application/pdf" }));
    a.download = state.result.fileName;
    a.click();
  }, [state.result]);

  return { state, generate, download };
};

// ── Form filler ────────────────────────────────────────────────────────────

function fillForm(pdfDoc: PDFDocument, values: PDFFieldValues, flatten: boolean) {
  const form = pdfDoc.getForm();

  let fields: ReturnType<typeof form.getFields> = [];
  try {
    fields = form.getFields();
    console.log(`📋 Found ${fields.length} AcroForm fields via getFields()`);
  } catch (err) {
    console.warn("⚠️ form.getFields() threw — falling back to raw field iteration:", err);
    fields = getSafeFields(form);
    console.log(`📋 Recovered ${fields.length} fields via raw iteration`);
  }

  if (fields.length === 0) {
    console.warn("⚠️ No AcroForm fields found in this PDF. Is it a fillable form?");
    return;
  }

  const matchedKeys = new Set<string>();

  for (const field of fields) {
    let name = "(unknown)";
    try {
      name = field.getName();
    } catch (err) {
      console.warn("⚠️ Could not read field name — skipping:", err);
      continue;
    }

    const value = values[name];
    if (value === undefined) {
      console.warn(`⬜ No answer for PDF field "${name}" — left empty`);
      continue;
    }

    matchedKeys.add(name);

    try {
      if (field instanceof PDFTextField) {
        field.setText(typeof value === "boolean" ? (value ? "Yes" : "No") : String(value));
        console.log(`✅ TextField  "${name}" = "${value}"`);
      } else if (field instanceof PDFCheckBox) {
        const checked = value === true || value === "true" || value === "yes" || value === "1";
        checked ? field.check() : field.uncheck();
        console.log(`✅ CheckBox   "${name}" = ${checked}`);
      } else if (field instanceof PDFRadioGroup) {
        field.select(String(value));
        console.log(`✅ RadioGroup "${name}" = "${value}"`);
      } else if (field instanceof PDFDropdown) {
        field.select(String(value));
        console.log(`✅ Dropdown   "${name}" = "${value}"`);
      } else {
        console.warn(`⚠️ Unsupported type "${field.constructor.name}" for field "${name}" — skipped`);
      }
    } catch (err) {
      console.warn(`❌ Failed to fill field "${name}":`, err);
    }
  }

  const unmatched = Object.keys(values).filter(k => !matchedKeys.has(k));
  if (unmatched.length) {
    console.group(`⚠️ ${unmatched.length} answer key(s) with no matching PDF field:`);
    unmatched.forEach(k => console.warn(`  "${k}" = "${values[k]}"`));
    console.groupEnd();
  }

  if (flatten) {
    try { form.flatten(); }
    catch (err) { console.warn("⚠️ form.flatten() failed — PDF saved unflattened:", err); }
  }
}

// ── Append uploaded files ──────────────────────────────────────────────────

/**
 * appendUploadedFiles
 *
 * Iterates all UploadedFile values in the answers and appends each one
 * to pdfDoc as additional pages after the filled form:
 *
 *   PDF files  → each page is copied directly into pdfDoc via copyPages().
 *                A cover page is prepended with the file's label so the
 *                reader knows what the document is.
 *
 *   Image files → embedded as JPEG or PNG on a new A4-sized page.
 *                 The field label is drawn as a heading at the top,
 *                 the image is scaled to fit below it with margins.
 *
 * Errors are caught per-file so one bad attachment never aborts the
 * rest of the generation.
 *
 * Called after fillForm() and before pdfDoc.save().
 */
async function appendUploadedFiles(
  pdfDoc: PDFDocument,
  answers: QuestionnaireAnswers
): Promise<void> {
  const files = extractUploadedFiles(answers);

  if (files.length === 0) return;

  console.group(`📎 Appending ${files.length} uploaded file(s)`);

  // Embed fonts once for all cover / label pages
  const fontBold   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontNormal = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const file of files) {
    console.log(`  → ${file.fileName} (${file.mimeType})`);
    try {
      if (file.mimeType === "application/pdf") {
        await appendPDF(pdfDoc, file, fontBold, fontNormal);
      } else if (file.mimeType.startsWith("image/")) {
        await appendImage(pdfDoc, file, fontBold, fontNormal);
      } else {
        // Non-visual file: add a text page noting the attachment by name
        appendTextPage(pdfDoc, file, fontBold, fontNormal);
        console.warn(`  ⚠️ Non-visual file type "${file.mimeType}" — added as text reference page`);
      }
    } catch (err) {
      console.warn(`  ❌ Failed to append "${file.fileName}":`, err);
      // Add a fallback error page so the attachment slot is not silently lost
      appendErrorPage(pdfDoc, file, fontBold, fontNormal);
    }
  }

  console.groupEnd();
}

/** Append all pages of an uploaded PDF, preceded by a labelled cover page */
async function appendPDF(
  dest: PDFDocument,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<typeof dest.embedFont>>,
  fontNormal: Awaited<ReturnType<typeof dest.embedFont>>
): Promise<void> {
  // Strip the data URL prefix to get raw base64
  const base64 = file.dataUrl.split(",")[1];
  const bytes   = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const srcDoc  = await PDFDocument.load(bytes);

  // Cover page
  addCoverPage(dest, file, fontBold, fontNormal, srcDoc.getPageCount());

  // Copy all pages
  const pageIndices = srcDoc.getPageIndices();
  const copied = await dest.copyPages(srcDoc, pageIndices);
  copied.forEach(page => dest.addPage(page));
}

/** Embed an uploaded image on a new page with a label heading */
async function appendImage(
  dest: PDFDocument,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<typeof dest.embedFont>>,
  fontNormal: Awaited<ReturnType<typeof dest.embedFont>>
): Promise<void> {
  const base64 = file.dataUrl.split(",")[1];
  const bytes   = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

  // Embed based on MIME type — pdf-lib supports JPEG and PNG natively
  let embeddedImage: Awaited<ReturnType<typeof dest.embedJpg>> | undefined;
  try {
    if (file.mimeType === "image/png") {
      embeddedImage = await dest.embedPng(bytes);
    } else {
      // JPEG, WEBP converted to JPEG, etc.
      embeddedImage = await dest.embedJpg(bytes);
    }
  } catch {
    // If embedding fails (e.g. WEBP not supported), fall through to text page
    appendTextPage(dest, file, fontBold, fontNormal);
    return;
  }

  // A4 page dimensions (points): 595 × 842
  const W = 595, H = 842;
  const MARGIN = 50;
  const HEADER_H = 80; // space reserved for the label heading

  const page = dest.addPage([W, H]);

  // Header area
  drawPageHeader(page, file, fontBold, fontNormal, W, H, MARGIN);

  // Image area: fill remaining space with aspect-ratio-preserving scaling
  const availW = W - MARGIN * 2;
  const availH = H - MARGIN - HEADER_H - MARGIN;

  const imgDims = embeddedImage.scaleToFit(availW, availH);

  const imgX = MARGIN + (availW - imgDims.width) / 2;
  const imgY = MARGIN;

  page.drawImage(embeddedImage, {
    x: imgX,
    y: imgY,
    width: imgDims.width,
    height: imgDims.height,
  });
}

/** Add a text-only reference page for non-visual file types */
function appendTextPage(
  dest: PDFDocument,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<typeof dest.embedFont>>,
  fontNormal: Awaited<ReturnType<typeof dest.embedFont>>
): void {
  const W = 595, H = 842, MARGIN = 50;
  const page = dest.addPage([W, H]);
  drawPageHeader(page, file, fontBold, fontNormal, W, H, MARGIN);

  page.drawText("This file was attached but cannot be displayed inline.", {
    x: MARGIN,
    y: H / 2,
    size: 11,
    font: fontNormal,
    color: rgb(0.4, 0.4, 0.4),
  });
  page.drawText(`File name: ${file.fileName}`, {
    x: MARGIN,
    y: H / 2 - 20,
    size: 10,
    font: fontNormal,
    color: rgb(0.4, 0.4, 0.4),
  });
}

/** Add an error reference page when a file fails to embed */
function appendErrorPage(
  dest: PDFDocument,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<typeof dest.embedFont>>,
  fontNormal: Awaited<ReturnType<typeof dest.embedFont>>
): void {
  const W = 595, H = 842, MARGIN = 50;
  const page = dest.addPage([W, H]);
  drawPageHeader(page, file, fontBold, fontNormal, W, H, MARGIN);

  page.drawText("⚠ This attachment could not be embedded.", {
    x: MARGIN,
    y: H / 2,
    size: 11,
    font: fontBold,
    color: rgb(0.8, 0.3, 0.1),
  });
  page.drawText(`File name: ${file.fileName}`, {
    x: MARGIN,
    y: H / 2 - 20,
    size: 10,
    font: fontNormal,
    color: rgb(0.4, 0.4, 0.4),
  });
  page.drawText("Please include a physical copy when filing with the court.", {
    x: MARGIN,
    y: H / 2 - 40,
    size: 10,
    font: fontNormal,
    color: rgb(0.4, 0.4, 0.4),
  });
}

/**
 * addCoverPage
 * Prepended before the pages of an appended PDF so the reader knows
 * what they are looking at.
 */
function addCoverPage(
  dest: PDFDocument,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<typeof dest.embedFont>>,
  fontNormal: Awaited<ReturnType<typeof dest.embedFont>>,
  pageCount: number
): void {
  const W = 595, H = 842, MARGIN = 50;
  const page = dest.addPage([W, H]);
  drawPageHeader(page, file, fontBold, fontNormal, W, H, MARGIN);

  page.drawText(`This document (${pageCount} page${pageCount !== 1 ? "s" : ""}) follows on the next page${pageCount !== 1 ? "s" : ""}.`, {
    x: MARGIN,
    y: H / 2,
    size: 11,
    font: fontNormal,
    color: rgb(0.35, 0.35, 0.35),
  });
}

/**
 * drawPageHeader
 * Draws a consistent header band on an attachment page:
 *   - "ATTACHMENT" label in small caps
 *   - file.label (the question text) as the document title
 *   - file.fileName in subdued text
 *   - a dividing rule
 */
function drawPageHeader(
  page: ReturnType<PDFDocument["addPage"]>,
  file: ReturnType<typeof extractUploadedFiles>[number],
  fontBold: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontNormal: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  W: number,
  H: number,
  MARGIN: number
): void {
  const TOP = H - MARGIN;

  // "ATTACHMENT" eyebrow
  page.drawText("ATTACHMENT", {
    x: MARGIN,
    y: TOP,
    size: 8,
    font: fontBold,
    color: rgb(0.09, 0.35, 0.91),
  });

  // Label / title
  page.drawText(file.label, {
    x: MARGIN,
    y: TOP - 18,
    size: 14,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.1),
    maxWidth: W - MARGIN * 2,
  });

  // Filename
  page.drawText(file.fileName, {
    x: MARGIN,
    y: TOP - 36,
    size: 9,
    font: fontNormal,
    color: rgb(0.5, 0.5, 0.5),
  });

  // Divider rule
  page.drawLine({
    start: { x: MARGIN, y: TOP - 46 },
    end:   { x: W - MARGIN, y: TOP - 46 },
    thickness: 0.75,
    color: rgb(0.09, 0.35, 0.91),
  });
}

// ── Safe field iterator fallback ───────────────────────────────────────────

function getSafeFields(form: any): any[] {
  const safe: any[] = [];
  try {
    const acroForm = form.acroForm;
    if (!acroForm) return safe;
    const allFields = acroForm.getAllFields?.() ?? [];
    for (const entry of allFields) {
      try {
        entry.getName();
        safe.push(entry);
      } catch (err) {
        console.warn("⚠️ Skipping unreadable AcroForm entry:", err);
      }
    }
  } catch (err) {
    console.warn("⚠️ Raw field iteration also failed:", err);
  }
  return safe;
}

// ── Fallback PDF builder ───────────────────────────────────────────────────

/**
 * buildFallbackPDF
 * Used when the PDF template file is not found at /public/pdf-forms/.
 * Generates a plain text summary of all filled values so development
 * can proceed without the real form file.
 */
async function buildFallbackPDF(pdfFile: string, values: PDFFieldValues): Promise<PDFDocument> {
  const doc      = await PDFDocument.create();
  const font     = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const W = 612, H = 792, margin = 50, lh = 18;
  const colLabel = margin, colValue = 260;

  let page = doc.addPage([W, H]);
  let y = H - margin;

  const ensurePage = (need = lh * 2) => {
    if (y - need < margin) { page = doc.addPage([W, H]); y = H - margin; }
  };

  page.drawText(`PDF Preview — ${pdfFile}`, {
    x: margin, y, size: 14, font: fontBold, color: rgb(0.09, 0.35, 0.91),
  });
  y -= 8;
  page.drawLine({ start: { x: margin, y }, end: { x: W - margin, y }, thickness: 1, color: rgb(0.09, 0.35, 0.91) });
  y -= 24;

  page.drawText("DRAFT — FORM FILE NOT YET LOADED", {
    x: 55, y: H / 2, size: 26, font: fontBold,
    color: rgb(0.9, 0.2, 0.2), opacity: 0.12, rotate: degrees(45),
  });

  for (const [key, value] of Object.entries(values)) {
    ensurePage();
    const label  = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    const valStr = value === true ? "✓ Yes" : value === false ? "No" : String(value ?? "");
    const lines  = wrapText(valStr, font, 10, W - colValue - margin);

    page.drawText(`${label}:`, { x: colLabel, y, size: 9, font: fontBold, color: rgb(0.3, 0.3, 0.3) });
    for (let i = 0; i < lines.length; i++) {
      if (i > 0) { ensurePage(); y -= lh; }
      page.drawText(lines[i], { x: colValue, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
    }
    y -= lh;
  }

  ensurePage(32);
  y -= 12;
  page.drawText(`Place the actual fillable PDF at /public/pdf-forms/${pdfFile} to use the real form.`, {
    x: margin, y, size: 8, font, color: rgb(0.5, 0.5, 0.5),
  });

  return doc;
}

function wrapText(text: string, font: any, size: number, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxW) { current = test; }
    else { if (current) lines.push(current); current = word; }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function today(): string {
  return new Date().toISOString().split("T")[0];
}
