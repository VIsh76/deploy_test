import { PDFDocument, StandardFonts, PDFName } from "pdf-lib";

/**
 * interfaceDict:
 * - Key: logical name you use in your app (not used directly by the filler)
 * - Value: [FN_pdf, FN_fdk]
 *    - FN_pdf: the exact field name in the PDF (what pdf-lib's field.getName() would return)
 *    - FN_fdk: the key in your formData object whose value should be written into FN_pdf
 */
export const interfaceDict: Record<string, [string, string]> = {
  CLAIMENT_LAST_NAME: ["FillText2", "yourLastName"],
  CLAIMENT_FIRST_NAME: ["FillText3", "yourFirstName"],
  CLAIMENT_MIDDLE_INITIAL: ["FillText4", "yourMiddleInitial"],
  CLAIMENT_ADDRESS: ["FillText5", "yourAddressLine"],
  CLAIMENT_BOROUGH_CITY: ["FillText6", "yourCity"],
  CLAIMENT_STATE: ["FillText7", "yourState"],
  CLAIMENT_ZIP: ["FillText8", "yourZip"],
  Claimant_Phone_No: ["Claimant_Phone_No", "yourPhone"],
  Claimant_EMAIL: ["Claimant_EMAIL", "yourEmail"],
  DEFENDANTS_LAST_NAME: ["DEFENDANTS_LAST_NAME", "landlordLastName"],
  DEFENDANTS_FIRST_NAME: ["DEFENDANTS_FIRST_NAME", "landlordFirstName"],
  DEFENDANTS_ADDRESS: ["DEFENDANTS_ADDRESS", "landlordAddressLine"],
  DEFENDANTS_BOROUGH_CITY: ["DEFENDANTS_BOROUGH_CITY", "landlordCity"],
  DEFENDANTS_ZIP: ["DEFENDANTS_ZIP", "landlordZip"],
  Date_of_Occurrence_or_Transaction: ["Date_of_Occurrence_or_Transaction", "moveOutDate"],
  // Example calculated amount (uncomment/add mapping when used)
  // AMOUNT_DUE: ["PDF_AmountFieldName", "calc:depositAmount-amountReturned"],
};

/* ---------------------------
   Helpers
   --------------------------- */
function parseNumber(value: any): number {
  if (value === null || value === undefined) return NaN;
  if (typeof value === "number") return value;
  const s = String(value).trim();
  const cleaned = s.replace(/[,$\u00A0]/g, "").replace(/\s+/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function formatCurrencyUSD(amount: number): string {
  if (!Number.isFinite(amount)) return "";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function formatDateLocalYYYYMMDD(input: any): string {
  if (!input) return "";
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/* ---------------------------
   Low-level helpers (for PDFs where the high-level API fails)
   --------------------------- */

/**
 * Set /NeedAppearances = true on the document's AcroForm (so viewer regenerates appearances).
 */
function setNeedAppearances(pdfDoc: PDFDocument) {
  try {
    const contextAny: any = (pdfDoc as any).context;
    const catalog: any = (pdfDoc as any).catalog;
    const acroRef = catalog.get(PDFName.of("AcroForm"));
    if (!acroRef) {
      console.warn("No AcroForm found in catalog; cannot set NeedAppearances.");
      return;
    }
    const acroDict = contextAny.lookup(acroRef);
    acroDict.set(PDFName.of("NeedAppearances"), contextAny.obj(true));
    console.log("Set AcroForm /NeedAppearances = true");
  } catch (e) {
    console.warn("Failed to set NeedAppearances:", e);
  }
}

/**
 * Low-level: walk pages and set widget annotation's /V to the given string value for annotations with /T == fieldName.
 * This mirrors the Python approach that updates annot.V and annot.AS.
 *
 * Note: For text fields we write /V as a PDF string. We also attempt to set /AS to the same name when appropriate.
 */
function lowLevelSetAnnotationValue(pdfDoc: PDFDocument, fieldName: string, value: string) {
  const contextAny: any = (pdfDoc as any).context;
  const pages: any[] = (pdfDoc as any).catalog.get("Pages") ? pdfDoc.getPages() : pdfDoc.getPages();

  // Iterate pages using high-level API (but access low-level node data)
  const pageRefs = (pdfDoc as any).context.enumerateIndirectObjects
    ? null
    : null; // noop - we use getPages() below

  for (const page of pdfDoc.getPages()) {
    try {
      const annotsRef = (page as any).node.get(PDFName.of("Annots"));
      if (!annotsRef) continue;
      const annots = contextAny.lookup(annotsRef);
      const size = annots ? annots.size() : 0;
      for (let i = 0; i < size; i++) {
        const annotRef = annots.get(i);
        const annot = contextAny.lookup(annotRef);
        if (!annot) continue;
        const tObj = annot.get(PDFName.of("T"));
        if (!tObj) continue;

        // Try to extract a JS string from tObj
        let tStr = "";
        try {
          // Many pdf-lib string objects have decodeText()
          if (typeof tObj.decodeText === "function") {
            tStr = tObj.decodeText();
          } else {
            tStr = String(tObj);
          }
        } catch {
          tStr = String(tObj);
        }

        if (tStr === fieldName) {
          // Write /V (value) as a PDF string object
          try {
            annot.set(PDFName.of("V"), contextAny.obj(value));
            // Also set /AS (appearance state) to same name as Python did — often helps
            // For text widgets AS may not be required, but some PDFs expect it.
            // We set it as a name object if it's a single token, else as a string fallback.
            try {
              annot.set(PDFName.of("AS"), PDFName.of(value));
            } catch {
              // fallback to string if Name creation fails
              annot.set(PDFName.of("AS"), contextAny.obj(value));
            }
            console.log(`Low-level set: annotation /T="${tStr}" -> /V="${value}" (page)`);
          } catch (err) {
            console.warn(`Low-level write to annotation ${tStr} failed:`, err);
          }
        }
      }
    } catch (err) {
      // Non-fatal page-level errors
      // console.warn("Error scanning page annotations:", err);
    }
  }
}

/* ---------------------------
   Main filler
   --------------------------- */

export async function fillPdfUsingInterface(
  pdfUrl: string,
  formData: Record<string, any>
): Promise<string> {
  // Fetch template PDF
  const res = await fetch(pdfUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch PDF at ${pdfUrl}: ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();

  // Load PDF
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // High-level form object
  const form = pdfDoc.getForm();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Existing high-level fields list (may be empty for some PDFs)
  const existingFields = form.getFields();
  const existingFieldNames = existingFields.map((f) => f.getName());
  console.log("High-level existing fields:", existingFieldNames);

  // Ensure viewer will regenerate appearances after /V changes
  setNeedAppearances(pdfDoc);

  for (const [logicalKey, [FN_pdf, FN_fdk]] of Object.entries(interfaceDict)) {
    let valueToWrite: any = undefined;

    // support calc: syntax
    if (typeof FN_fdk === "string" && FN_fdk.startsWith("calc:")) {
      const expr = FN_fdk.slice("calc:".length).trim();
      const parts = expr.includes("-") ? expr.split("-") : expr.split(",");
      const Akey = parts[0]?.trim();
      const Bkey = parts[1]?.trim();
      const A = parseNumber(formData?.[Akey]);
      const B = parseNumber(formData?.[Bkey]);
      const diff = (Number.isFinite(A) ? A : 0) - (Number.isFinite(B) ? B : 0);
      valueToWrite = formatCurrencyUSD(diff);
    } else {
      valueToWrite = formData?.[FN_fdk];
    }

    // Date formatting
    if (valueToWrite instanceof Date || (typeof valueToWrite === "string" && !isNaN(Date.parse(valueToWrite)))) {
      valueToWrite = formatDateLocalYYYYMMDD(valueToWrite);
    }

    // For checkboxes we often want to set boolean; for text fields, convert to string
    if (valueToWrite === undefined || valueToWrite === null || valueToWrite === "") {
      console.debug(`Skipping ${FN_pdf} (resolved empty value)`);
      continue;
    }

    const stringValue = String(valueToWrite);
    console.log(`Will write PDF field "${FN_pdf}" with value:`, stringValue);

    // Try high-level API first: find a form field object with exact name
    const highField = existingFields.find((f) => f.getName() === FN_pdf);
    if (highField) {
      const fAny: any = highField;
      try {
        if (typeof fAny.setText === "function") {
          fAny.setText(stringValue);
          if (typeof fAny.updateAppearances === "function") fAny.updateAppearances(helvetica);
          console.log(`High-level: setText for ${FN_pdf}`);
          continue;
        } else if (typeof fAny.check === "function") {
          const shouldCheck = !!stringValue && stringValue !== "false" && stringValue !== "0";
          if (shouldCheck) fAny.check(); else if (typeof fAny.uncheck === "function") fAny.uncheck();
          console.log(`High-level: checkbox set for ${FN_pdf} -> ${shouldCheck}`);
          continue;
        } else if (typeof fAny.select === "function") {
          fAny.select(stringValue);
          console.log(`High-level: select ${FN_pdf} -> ${stringValue}`);
          continue;
        }
      } catch (err) {
        console.warn(`High-level API failed for ${FN_pdf}:`, err);
        // fall through to low-level
      }
    }

    // If not handled by high-level or not found, use low-level annotation update (mirrors the Python approach)
    try {
      lowLevelSetAnnotationValue(pdfDoc, FN_pdf, stringValue);
    } catch (err) {
      console.error(`Low-level fallback failed for ${FN_pdf}:`, err);
    }
  }

  // Flatten form if you want the result non-editable (optional)
  try {
    form.flatten();
  } catch (e) {
    // Non-fatal
  }

  // Save and return object URL
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  console.log("Generated filled PDF URL:", url);
  return url;
}