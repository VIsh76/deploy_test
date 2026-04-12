import { format } from "date-fns";
import type { PDFFormConfig } from "../types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

/**
 * NYC CIVIL COURT — PDF FORM CONFIG (CIV-SC-50)
 *
 * Most text fields map automatically by id (CLAIMENT_LAST_NAME, etc.).
 *
 * Overrides handle two things:
 *   1. Today's date injected into TODAYS_DATE
 *   2. Multiselect groups expanded into individual PDF checkbox fields
 *
 * e.g. answers.damage_caused_to = ["CheckBox_automobile", "CheckBox_person"]
 *   → PDF field CheckBox_automobile = true
 *   → PDF field CheckBox_person     = true
 *   → PDF field CheckBox_real_property = false
 */

const ALL_CHECKBOXES = [
  "CheckBox_automobile", "CheckBox_other_personal_property",
  "CheckBox_real_property", "CheckBox_person",
  "CheckBox_proper_repair", "CheckBox_proper_services",
  "CheckBox_proper_merchandise", "CheckBox_goods_paid_for",
  "CheckBox_security", "CheckBox_property",
  "CheckBox_deposit", "CheckBox_moneyloaned",
  "CheckBox_salary", "CheckBox_for_services_rendered",
  "CheckBox_insurance_claim", "CheckBox_rent",
  "CheckBox_commission", "CheckBox_for_goods_sold_and_delivered",
  "CheckBox_contract", "CheckBox_lease",
  "CheckBox_warranty", "CheckBox_agreement",
  "CheckBox_luggage", "CheckBox_time_from_work", "CheckBox_use_of_property",
  "CheckBox_bounced", "CheckBox_stopped",
];

const MULTISELECT_GROUPS = [
  "damage_caused_to", "failure_to_provide", "failure_to_return",
  "failure_to_pay", "breach_of", "loss_of", "returned_check",
];

function expandCheckboxes(answers: QuestionnaireAnswers): Record<string, boolean> {
  const selected = new Set<string>();
  for (const group of MULTISELECT_GROUPS) {
    const val = answers[group];
    if (Array.isArray(val)) val.forEach(v => selected.add(String(v)));
  }
  const result: Record<string, boolean> = {};
  for (const name of ALL_CHECKBOXES) {
    result[name] = selected.has(name);
  }
  return result;
}

export const nycCivilCourtForm: PDFFormConfig = {
  templateId: "nyc_civil_court",
  pdfFile:    "NYC_civilcourt.pdf",

  overrides: {
    // Today is when you give it to the agent; TODAYS_DATE: () => format(new Date(), "MM/dd/yyyy"),

    Place_of_occurrence_if_Auto_Accident: (a) =>
      a.is_auto_accident === "true" || a.is_auto_accident === true
        ? String(a.Place_of_occurrence_if_Auto_Accident ?? "")
        : "",

    // Expand multiselect groups → individual checkbox booleans
    ...Object.fromEntries(
      ALL_CHECKBOXES.map(name => [
        name,
        (a: QuestionnaireAnswers) => expandCheckboxes(a)[name],
      ])
    ),
  },
};