import { PDFDocument, PDFName } from "pdf-lib";

/* (Keep your interfaceDict here — omitted in this snippet for brevity; reuse your existing mapping) */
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
};

/* ---------- helpers (same as before) ---------- */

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
function pdfObjToString(obj: any): string {
  if (!obj) return "";
  try {
    if (typeof obj.decodeText === "function") return obj.decodeText();
  } catch {}
  try {
    return String(obj);
  } catch {
    return "";
  }
}

/* ---------- low-level utilities ---------- */

function setNeedAppearances(pdfDoc: PDFDocument) {
  try {
    const contextAny: any = (pdfDoc as any).context;
    const catalog: any = (pdfDoc as any).catalog;
    const acroRef = catalog.get(PDFName.of("AcroForm"));
    if (!acroRef) return;
    const acroDict = contextAny.lookup(acroRef);
    acroDict.set(PDFName.of("NeedAppearances"), contextAny.obj(true));
    console.log("Set /AcroForm /NeedAppearances = true");
  } catch (e) {
    console.warn("Could not set NeedAppearances:", e);
  }
}

/** set /V and /AS on a widget annot; also set Parent/V if present */
function setWidgetAndParentValue(
  pdfDoc: PDFDocument,
  widget: any,
  value: string
) {
  const context: any = (pdfDoc as any).context;
  const pdfValue = context.obj(String(value));

  // 1️⃣ Write to parent field (THIS IS THE IMPORTANT PART)
  const parentRef = widget.get(PDFName.of("Parent"));
  if (parentRef) {
    const parent = context.lookup(parentRef);
    parent.set(PDFName.of("V"), pdfValue);
  }

  // (Optional but safe) mirror on widget
  widget.set(PDFName.of("V"), pdfValue);

  // DO NOT set /AS for text fields
}

/* ---------- main low-level filler ---------- */

export async function fillPdfUsingInterfaceLowLevel(
  pdfUrl: string,
  formData: Record<string, any>
): Promise<string> {
  // fetch and load
  const res = await fetch(pdfUrl);
  if (!res.ok) throw new Error(`Failed to fetch PDF at ${pdfUrl}: ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // build widget index and log them
  const contextAny: any = (pdfDoc as any).context;
  const widgetIndex: Array<{ annot: any; tName: string; pageIndex: number }> = [];
  const pages = pdfDoc.getPages();
  for (let p = 0; p < pages.length; p++) {
    const page = pages[p];
    try {
      const annotsRef = (page as any).node.get(PDFName.of("Annots"));
      if (!annotsRef) continue;
      const annots = contextAny.lookup(annotsRef);
      if (!annots || typeof annots.size !== "function") continue;
      const n = annots.size();
      for (let i = 0; i < n; i++) {
        try {
          const annotRef = annots.get(i);
          const annot = contextAny.lookup(annotRef);
          if (!annot) continue;
          const tObj = annot.get(PDFName.of("T"));
          const tName = pdfObjToString(tObj);
          const hasAP = !!annot.get(PDFName.of("AP"));
          const hasV = !!annot.get(PDFName.of("V"));
          const hasAS = !!annot.get(PDFName.of("AS"));
          widgetIndex.push({ annot, tName, pageIndex: p });
          console.log(`Widget page ${p + 1}: /T="${tName}", hasAP=${hasAP}, hasV=${hasV}, hasAS=${hasAS}`);
        } catch (e) {
          // ignore annot-level parse errors
        }
      }
    } catch (e) {
      // ignore page level
    }
  }
  console.log(`Indexed ${widgetIndex.length} widget annotations`);

  // Also collect top-level AcroForm /Fields, update their /V if matched
  let acroFieldIndex: Array<{ field: any; tName: string }> = [];
  try {
    const catalog: any = (pdfDoc as any).catalog;
    const acroRef = catalog.get(PDFName.of("AcroForm"));
    if (acroRef) {
      const acro = contextAny.lookup(acroRef);
      const fieldsRef = acro.get(PDFName.of("Fields"));
      if (fieldsRef) {
        const fieldsArr = contextAny.lookup(fieldsRef);
        if (fieldsArr && typeof fieldsArr.size === "function") {
          for (let i = 0; i < fieldsArr.size(); i++) {
            try {
              const fRef = fieldsArr.get(i);
              const f = contextAny.lookup(fRef);
              if (!f) continue;
              const tObj = f.get(PDFName.of("T"));
              const tName = pdfObjToString(tObj);
              acroFieldIndex.push({ field: f, tName });
              console.log("AcroForm field:", tName);
            } catch {}
          }
        }
      }
    }
  } catch (e) {
    // ignore
  }

  // set NeedAppearances
  setNeedAppearances(pdfDoc);

  // iterate mapping and write
  for (const [logicalKey, [FN_pdf, FN_fdk]] of Object.entries(interfaceDict)) {
    // compute valueToWrite
    let valueToWrite: any;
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

    if (valueToWrite instanceof Date || (typeof valueToWrite === "string" && !isNaN(Date.parse(valueToWrite)))) {
      valueToWrite = formatDateLocalYYYYMMDD(valueToWrite);
    }

    if (valueToWrite === undefined || valueToWrite === null || valueToWrite === "") {
      console.debug(`Skipping ${FN_pdf} (empty resolved value)`);
      continue;
    }

    const sVal = String(valueToWrite);
    console.log(`Writing ${logicalKey} -> "${FN_pdf}" <= "${sVal}"`);

    // write to widget annotations with matching /T
    const matches = widgetIndex.filter((w) => w.tName === FN_pdf);
    if (matches.length === 0) {
      console.warn(`No widget annotation found for /T="${FN_pdf}"`);
    } else {
      for (const m of matches) {
        setWidgetAndParentValue(pdfDoc, m.annot, sVal);
        console.log(` - wrote to widget on page ${m.pageIndex + 1}`);
      }
    }

    // also write to top-level field dicts if present
    const afMatches = acroFieldIndex.filter((af) => af.tName === FN_pdf);
    if (afMatches.length > 0) {
      for (const af of afMatches) {
        try {
          af.field.set(PDFName.of("V"), (pdfDoc as any).context.obj(sVal));
          console.log(` - also set AcroForm field /V for "${FN_pdf}"`);
        } catch (e) {
          console.warn("Failed to set AcroForm field /V:", e);
        }
      }
    }
  }

  // serialize and return URL
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  console.log("Created filled PDF URL:", url);
  return url;
}