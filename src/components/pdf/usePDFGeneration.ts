import { useState, useCallback, useEffect } from "react";
import { PDFDocument, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown } from "pdf-lib";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import type { PDFFormConfig, PDFFieldValues, PDFGenerationResult, PDFGenerationState } from "./types";
import { buildFieldValues } from "./coerce";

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

  useEffect(() => {
    return () => {
      if (state.result?.previewUrl) URL.revokeObjectURL(state.result.previewUrl);
    };
  }, [state.result?.previewUrl]);

  const generate = useCallback(async () => {
    setState({ status: "generating", result: null, error: null });

    try {
      // ── 1. Build field values ────────────────────────────────
      const autoValues: PDFFieldValues = buildFieldValues(answers);

      if (config.overrides) {
        for (const [key, override] of Object.entries(config.overrides)) {
          autoValues[key] = typeof override === "function" ? override(answers) : override;
        }
      }

      // ── 2. postProcess (e.g. expand grouped checkboxes) ──────
      const finalValues: PDFFieldValues = config.postProcess
        ? config.postProcess(autoValues, answers)
        : autoValues;

      // ── 3. Log all computed field values before touching PDF ─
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

      // ── 4. Fetch PDF ─────────────────────────────────────────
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

      // ── 4. Serialize ─────────────────────────────────────────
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

  // ── Get fields defensively ───────────────────────────────────────────────
  // form.getFields() throws UnexpectedObjectTypeError on PDFs with malformed
  // or non-standard AcroForm entries (e.g. signature fields, badly exported PDFs).
  // We fall back to iterating the raw AcroForm Kids array field-by-field.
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

  const getFieldType = (f: any) => {
    if (f instanceof PDFTextField)  return "TextField";
    if (f instanceof PDFCheckBox)   return "CheckBox";
    if (f instanceof PDFRadioGroup) return "RadioGroup";
    if (f instanceof PDFDropdown)   return "Dropdown";
    return f.constructor.name;
  };

  // Log field map
  console.group("📋 PDF AcroForm fields:");
  console.table(fields.map(f => ({
    name:     f.getName(),
    type:     getFieldType(f),
    hasValue: values[f.getName()] !== undefined,
  })));
  console.groupEnd();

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
      // Never let one bad field break the rest
    }
  }

  // Report unmatched answer keys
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

/**
 * Fallback field iterator — walks the raw AcroForm Kids array one entry at a
 * time, skipping any entry that throws. Used when form.getFields() itself fails
 * due to a malformed field in the PDF (e.g. unsigned signature fields,
 * non-standard widget annotations).
 */
function getSafeFields(form: any): any[] {
  const safe: any[] = [];
  try {
    const acroForm = form.acroForm;
    if (!acroForm) return safe;

    const allFields = acroForm.getAllFields?.() ?? [];
    for (const entry of allFields) {
      try {
        // Trigger getName() to verify the field is readable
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

// ── Fallback PDF ───────────────────────────────────────────────────────────

async function buildFallbackPDF(pdfFile: string, values: PDFFieldValues): Promise<PDFDocument> {
  const { rgb, StandardFonts, degrees } = await import("pdf-lib");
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