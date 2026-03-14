import { format } from "date-fns";
import type { PDFFormConfig } from "../types";

/**
 * HP ACTION — PDF FORM CONFIG
 *
 * Only overrides are needed here. Every field whose PDF field name matches
 * the questionnaire answer key is filled automatically.
 *
 * Overrides handle:
 *   - Computed values  (court_county derived from borough)
 *   - Renamed fields   (PDF uses "phone_home", questionnaire uses "phone_home" — no override needed)
 *   - Today's date     (letter_date, request_date)
 *   - Multi-answer summaries (inspection_times_summary)
 *
 * To discover real field names once you have the PDF:
 *   const form = pdfDoc.getForm();
 *   console.log(form.getFields().map(f => ({ name: f.getName(), type: f.constructor.name })));
 */

const BOROUGH_COURT: Record<string, string> = {
  manhattan:     "New York County",
  brooklyn:      "Kings County",
  bronx:         "Bronx County",
  queens:        "Queens County",
  staten_island: "Richmond County",
};

const TIME_LABELS: Record<string, string> = {
  weekday_9_1:  "Mon-Fri 9AM-1PM",
  weekday_12_5: "Mon-Fri 12PM-5PM",
  weekday_4_9:  "Mon-Fri 4PM-9PM",
  weekend_9_5:  "Sat-Sun 9AM-5PM",
};

export const hpActionForm: PDFFormConfig = {
  templateId: "hp_action",
  pdfFile:    "NYC_civilcourt.pdf",

  overrides: {
    // Derived from borough answer
    court_county: (a) => BOROUGH_COURT[String(a.borough ?? "")] ?? "",

    // Today's date (not a questionnaire field)
    request_date: () => format(new Date(), "MM/dd/yyyy"),

    // Human-readable inspection time summary
    inspection_times_summary: (a) =>
      Array.isArray(a.inspection_times)
        ? (a.inspection_times as string[]).map(t => TIME_LABELS[t] ?? t).join(", ")
        : "",
  },
};
