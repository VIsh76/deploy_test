import { PDFDocument, StandardFonts, PDFName } from "pdf-lib";

/**
 * Mapping from your UI field keys to PDF form field names and (optional) page names.
 * Update this to match your project's dictionary: KEY: ["pdf_field_name", "page_name?"]
 *
 * Example:
 * {
 *   firstName: ["given_name_field"],
 *   agree: ["accept_terms_checkbox", "Page1"]
 * }
 */
export const FIELD_MAP: Record<string, [string, string?]> = {
    //CLAIMENT_LAST_NAME: ["FillText2", "yourLastName"],
    //CLAIMENT_FIRST_NAME: ["FillText3", "yourFirstName"],
    //CLAIMENT_MIDDLE_INITIAL: ["FillText4", "yourMiddleInitial"],
    //CLAIMENT_ADDRESS: ["FillText5", "yourAddressLine"],
    //CLAIMENT_BOROUGH_CITY: ["FillText6", "yourCity"],
    //CLAIMENT_STATE: ["FillText7", "yourState"],
    //CLAIMENT_ZIP: ["FillText8", "yourZip"],
    //Claimant_Phone_No: ["Claimant_Phone_No", "yourPhone"],
    //Claimant_EMAIL: ["Claimant_EMAIL", "yourEmail"],
    //DEFENDANTS_LAST_NAME: ["DEFENDANTS_LAST_NAME", "landlordLastName"],
    //DEFENDANTS_FIRST_NAME: ["DEFENDANTS_FIRST_NAME", "landlordFirstName"],
    //DEFENDANTS_ADDRESS: ["DEFENDANTS_ADDRESS", "landlordAddressLine"],
    //DEFENDANTS_BOROUGH_CITY: ["DEFENDANTS_BOROUGH_CITY", "landlordCity"],
    //DEFENDANTS_ZIP: ["DEFENDANTS_ZIP", "landlordZip"],
    //Date_of_Occurrence_or_Transaction: ["Date_of_Occurrence_or_Transaction", "moveOutDate"],
  };

/**
 * Fill a PDF form and open the filled PDF in a new browser tab/window.
 *
 * - pdfUrl: URL to the PDF (e.g. "/data/form.pdf")
 * - formData: either
 *     a) a plain object of UI keys -> values, using the FIELD_MAP above to map to PDF fields
 *        { firstName: "Alice", age: 30, agreeTerms: true }
 *
 *     b) an object containing `values` and `mappings` if you want to pass mapping inline:
 *        {
 *          values: { firstName: "Alice", age: 30 },
 *          mappings: { firstName: ["pdf_first"], age: ["pdf_age_field"] }
 *        }
 *
 * Notes:
 * - This uses pdf-lib to fill AcroForm fields (text fields, checkboxes, radio groups, dropdowns).
 * - It will attempt to set the field by type; unsupported/missing fields are logged to console.
 * - It embeds a simple font and updates field appearances so text shows correctly.
 * - The filled PDF is opened in a new tab via a blob URL.
 */
export async function fillPdfUsingInterface(
  pdfUrl: string,
  formData: Record<string, any>
): Promise<string> {
  // Resolve whether the caller passed { values, mappings } or plain values object
  let values: Record<string, any> = formData;
  let mapping: Record<string, [string, string?]> = FIELD_MAP;

  if (
    formData &&
    typeof formData === "object" &&
    ("values" in formData || "mappings" in formData)
  ) {
    values = formData.values ?? {};
    mapping = formData.mappings ?? FIELD_MAP;
  }

  // Fetch PDF bytes
  const res = await fetch(pdfUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch PDF at ${pdfUrl}: ${res.status} ${res.statusText}`);
  }
  const arrayBuffer = await res.arrayBuffer();

  // Load PDF
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // Ensure the PDF has a form
  const form = pdfDoc.getForm ? pdfDoc.getForm() : null;
  if (!form) {
    throw new Error("PDF does not have an AcroForm to fill.");
  }

  // Embed a standard font and update appearances so filled text is visible
  //const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  //try {
  //  form.updateFieldAppearances(font);
  //} catch (e) {
    // Older/newer pdf-lib versions may differ; ignore if not supported
    // (we still tried to set appearances)
  //}

  // Helper to try setting a field by type (text, checkbox, radio, dropdown)
  const trySetField = (pdfFieldName: string, rawValue: any): boolean => {
    const value = rawValue === null || rawValue === undefined ? "" : rawValue;

    // Try text field
    try {
      const tf = form.getTextField(pdfFieldName);
      tf.setText(String(value));
      return true;
    } catch (e) {
      // not a text field (or not found)
    }

    // Try checkbox
    try {
      const cb = form.getCheckBox(pdfFieldName);
      if (value === true || value === "true" || value === 1 || value === "1") {
        cb.check();
      } else {
        cb.uncheck();
      }
      return true;
    } catch (e) {}

    // Try radio group
    try {
      const rg = form.getRadioGroup(pdfFieldName);
      // radio selection expects the option value (string)
      rg.select(String(value));
      return true;
    } catch (e) {}

    // Try dropdown
    try {
      const dd = form.getDropdown(pdfFieldName);
      dd.select(String(value));
      return true;
    } catch (e) {}

    // Try button (we can't set button "value" in a meaningful way)
    try {
      form.getButton(pdfFieldName);
      // nothing to set for generic buttons
      return true;
    } catch (e) {}

    return false;
  };

  // Iterate provided UI values and fill corresponding PDF fields using mapping
  for (const uiKey of Object.keys(values)) {
    const value = values[uiKey];
    const mapEntry = mapping[uiKey];
    const pdfFieldName = Array.isArray(mapEntry) && mapEntry.length > 0 ? mapEntry[0] : uiKey;

    const ok = trySetField(pdfFieldName, value);
    if (!ok) {
      // If mapping includes a page name as second element, we could attempt a page-scoped search,
      // but pdf-lib works by field name; log helpful debugging info.
      console.warn(
        `Could not set PDF field "${pdfFieldName}" (from UI key "${uiKey}"). Value:`,
        value
      );
    }
  }

  // Optionally flatten form so fields are no longer editable:
  try {
    form.flatten();
  } catch (e) {
    // flatten may throw on some PDFs — ignore if not supported
    console.warn("Could not flatten form")
  }

  // Save PDF and open in new tab
  console.log("0")
  const pdfBytes = await pdfDoc.save();
  console.log("1")
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  console.log("2")
  const blobUrl = URL.createObjectURL(blob);
  console.log("3")

  // Open in new tab/window
  //window.open(blobUrl, "_blank", "noopener,noreferrer"); //OTHER
  //window.open(blobUrl, "_blank"); //ORIGINAL

  // Revoke blob URL after some time to avoid leaking
  // setTimeout(() => {
  //   try {
  //     URL.revokeObjectURL(blobUrl);
  //   } catch (e) {
  //     // ignore
  //   }
  // }, 60_000);
  return blobUrl
}


////////////
export async function fillPDF_1(pdfUrl: string, formData: Record<string, any>): Promise<string> {
  const res = await fetch(pdfUrl);
  if (!res.ok) {
    throw new Error("Failed to fetch PDF");
  }
  const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
  // TEST ADDED:
  const ctx: any = (pdfDoc as any).context;
  const catalog: any = (pdfDoc as any).catalog;  
  const acroFormRef = catalog.get(PDFName.of("AcroForm"));
  const acroForm = ctx.lookup(acroFormRef);
  const fieldsRef = acroForm.get(PDFName.of("Fields"));
  console.log("Has XFA:", acroForm?.lookup(PDFName.of("XFA")));
  
  //
  console.log("STEP0:",fieldsRef);
  const form = pdfDoc.getForm();
  console.log("STEP1", form);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);



  let fields: any[] = [];
  try {
    console.log("STEP2:", font);
    fields = form.getFields();
    console.log("Detected fields:", fields.map(f => f.getName()));
    console.log("STEP3:", fields);
  } catch (err) {
    console.error("Cannot read AcroForm fields at all:", err);
    throw err;
  }

  for (const field of fields) {
    try {
      const fAny: any = field;

      if (typeof fAny.setText === "function") {
        fAny.setText("One");
        fAny.updateAppearances(font);
        console.log(`Filled text field: ${field.getName()}`);
      } else if (typeof fAny.check === "function") {
        fAny.check();
        console.log(`Checked box: ${field.getName()}`);
      } else if (typeof fAny.select === "function") {
        const opts = fAny.getOptions?.();
        if (opts?.length) {
          fAny.select(opts[0]);
        }
        console.log(`Selected option for: ${field.getName()}`);
      }
    } catch (err) {
      console.warn(`Skipping field ${field.getName()}`, err);
    }
  }

  // DO NOT flatten yet — keep editable
  const pdfBytes = await pdfDoc.save();

  const blobUrl = URL.createObjectURL(
    new Blob([pdfBytes], { type: "application/pdf" })
  );

  return blobUrl;
}

////////


export async function loadPdf(pdfUrl: string,
  formData: Record<string, any>
): Promise<string> {
  try {
    const response = await fetch(pdfUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch PDF: ${response.status}`);
    }
    
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    //window.open(blobUrl, "_blank", "noopener,noreferrer");
    return blobUrl
  } catch (err) {
    console.error("Failed to load PDF:", err);
    alert("Unable to load PDF.");
  }
  
}
