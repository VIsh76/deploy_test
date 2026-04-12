import type { DocGenConfig } from "../docgen";
import demandLetterTemplate from "@/data/doc_templates/demand-letter.txt?raw";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

function parseAmount(val: unknown): number {
  const n = parseFloat(String(val ?? 0).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

export const demandLetterConfig: DocGenConfig = {
  id:          "demand-letter",
  name:        "Demand Letter",
  description: "Formal demand for return of security deposit sent before filing in court.",
  template:    demandLetterTemplate,
  overrides: {
    TODAY_DATE: () =>
      new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),

    CLAIMANT_FULL_NAME: (a: QuestionnaireAnswers) => {
      const first = String(a.CLAIMENT_FIRST_NAME    ?? "").trim();
      const mi    = String(a.CLAIMENT_MIDDLE_INITIAL ?? "").trim();
      const last  = String(a.CLAIMENT_LAST_NAME     ?? "").trim();
      return [first, mi ? `${mi}.` : "", last].filter(Boolean).join(" ");
    },

    DEFENDANT_FULL_NAME: (a: QuestionnaireAnswers) => {
      const first = String(a.DEFENDANTS_FIRST_NAME ?? "").trim();
      const last  = String(a.DEFENDANTS_LAST_NAME  ?? "").trim();
      return [first, last].filter(Boolean).join(" ");
    },

    AMOUNT_OWED: (a: QuestionnaireAnswers) => {
      const deposited = parseAmount(a.deposit_amount);
      const returned  = parseAmount(a.amount_returned);
      return `$${Math.max(0, deposited - returned).toFixed(2)}`;
    },
  },
};
