/**
 * CheckPDF: load a PDF from a URL, print all fillable field names,
 * fill them with the value "1", open the new PDF in a new tab, and
 * return the object URL (string) of the modified PDF.
 *
 * Notes:
 * - This implementation uses pdf-lib and is intended to run in a browser environment.
 * - The source PDF must be fetchable from the browser (CORS must allow it).
 * - Install: npm install pdf-lib
 *
 * Example:
 *   const url = await CheckPDF('https://example.com/my.pdf');
 *   // url is a blob: URL that was also opened in a new tab
 */

import { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList } from 'pdf-lib';

export async function CheckPDF(pdfURL: string,  formData: Record<string, any>): Promise<string> {
  // Fetch the PDF
  const res = await fetch(pdfURL);
  if (!res.ok) {
    throw new Error(`Failed to fetch PDF (${res.status} ${res.statusText})`);
  }
  const arrayBuffer = await res.arrayBuffer();

  // Load PDF document
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // Get the AcroForm (form) and its fields
  const form = pdfDoc.getForm();
  const fields = form.getFields();

  if (fields.length === 0) {
    console.log('No fillable fields found in PDF.');
  } else {
    console.log(`Found ${fields.length} fillable field(s):`);
    for (const field of fields) {
      const name = field.getName();
      console.log(name);

      // Try to set the value "1" appropriately depending on field type.
      try {
        if (field instanceof PDFTextField) {
          field.setText('1');
        } else if (field instanceof PDFCheckBox) {
          // check the box (value "1" interpreted as checked)
          field.check();
        } else if (field instanceof PDFRadioGroup) {
          // attempt to select an option named "1"
          try {
            field.select('1');
          } catch {
            // fallback: select the first option if exists
            const opts = (field as any).getOptions?.();
            if (Array.isArray(opts) && opts.length > 0) field.select(opts[0]);
          }
        } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
          // try to select "1" or fallback to first option
          try {
            (field as any).select('1');
          } catch {
            const opts = (field as any).getOptions?.();
            if (Array.isArray(opts) && opts.length > 0) (field as any).select(opts[0]);
          }
        } else {
          // Generic fallback: if setText exists, call it.
          if (typeof (field as any).setText === 'function') {
            (field as any).setText('1');
          } else {
            console.warn(`Field "${name}" type is not recognized and cannot be set to "1".`);
          }
        }
      } catch (err) {
        console.warn(`Could not set field "${name}" to "1":`, err);
      }
    }
  }

  // Optionally flatten fields so they are not editable:
  // form.flatten(); // uncomment if you want the filled values to be non-editable

  // Save updated PDF bytes
  const modifiedBytes = await pdfDoc.save();

  // Create a blob URL and open in a new tab
  const blob = new Blob([modifiedBytes], { type: 'application/pdf' });
  const objectUrl = URL.createObjectURL(blob);
  // Open new tab/window with the modified PDF
  window.open(objectUrl, '_blank');

  // Return the blob URL string
  return objectUrl;
}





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
  