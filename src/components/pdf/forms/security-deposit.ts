import { format } from "date-fns";
import type { PDFFormConfig } from "../types";

/**
 * SECURITY DEPOSIT — PDF FORM CONFIG
 *
 * Targets the demand letter PDF.
 * All standard fields (claimant_name, landlord_name, deposit_amount, etc.)
 * are filled automatically from questionnaire answer keys.
 *
 * Overrides handle computed values only.
 */

export const securityDepositForm: PDFFormConfig = {
  templateId: "security_deposit",
  pdfFile:    "security-deposit-demand.pdf",

  overrides: {
    // Today's date
    letter_date: () => format(new Date(), "MMMM d, yyyy"),

    // Amount owed = deposit - returned
    amount_owed: (a) => {
      const deposited = parseFloat(String(a.deposit_amount  ?? 0)) || 0;
      const returned  = parseFloat(String(a.amount_returned ?? 0)) || 0;
      const owed = Math.max(deposited - returned, 0);
      return `$${owed.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
    },

    // Flag if deposit exceeded one month's rent (NYC GOL § 7-108)
    deposit_exceeded_limit: (a) => {
      const deposited = parseFloat(String(a.deposit_amount ?? 0)) || 0;
      const rent      = parseFloat(String(a.monthly_rent  ?? 0)) || 0;
      return rent > 0 && deposited > rent;
    },
  },
};
