import { format } from "date-fns";
import type { PDFFormConfig } from "../types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

/**
 * DEPOSIT CLAIM — PDF FORM CONFIG (CIV-SC-50 / NYC_civilcourt.pdf)
 *
 * Post-processing:
 *   1. CheckBox_deposit = true  (marks the "failure to return deposit" checkbox)
 *   2. CheckBox_security = true (marks the "failure to return security" checkbox)
 *   3. Amount_Claimed = deposit_amount - amount_returned
 *   4. TODAYS_DATE = today
 *   5. All other checkboxes = false (so they are unchecked in the PDF)
 *
 * Field mapping: most claimant/defendant fields auto-map by id from
 * shared/claimant.json and shared/defendant.json (CLAIMENT_LAST_NAME, etc.)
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

function parseAmount(val: unknown): number {
  if (!val) return 0;
  const n = parseFloat(String(val).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export const depositClaimForm: PDFFormConfig = {
  templateId: "deposit_claim",
  pdfFile: "NYC_civilcourt.pdf",

  overrides: {
    // Today's date
    TODAYS_DATE: () => format(new Date(), "MM/dd/yyyy"),

    // Amount owed = deposit - returned
    Amount_Claimed: (a: QuestionnaireAnswers) => {
      const deposited = parseAmount(a.deposit_amount);
      const returned = parseAmount(a.amount_returned);
      const owed = Math.max(deposited - returned, 0);
      return formatUSD(owed);
    },
    // Borough / City: if "other" was selected, use the free-text field instead
    CLAIMENT_BOROUGH_CITY: (a: QuestionnaireAnswers) =>
      a.CLAIMENT_BOROUGH_CITY === "other"
        ? String(a.CLAIMENT_BOROUGH_CITY_OTHER ?? "")
        : String(a.CLAIMENT_BOROUGH_CITY ?? ""),

    DEFENDANTS_BOROUGH_CITY: (a: QuestionnaireAnswers) =>
      a.DEFENDANTS_BOROUGH_CITY === "other"
        ? String(a.DEFENDANTS_BOROUGH_CITY_OTHER ?? "")
        : String(a.DEFENDANTS_BOROUGH_CITY ?? ""),

    // Deposit-specific checkboxes = true
    // CheckBox_deposit: () => true,
    CheckBox_security: () => true,

    // All other checkboxes explicitly = false
//    ...Object.fromEntries(
//      ALL_CHECKBOXES.filter((name) => name !== "CheckBox_deposit" && name !== "CheckBox_security").map((name) => [name, () => false])),
  },
};