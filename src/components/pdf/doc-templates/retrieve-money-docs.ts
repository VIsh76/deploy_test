import type { DocGenConfig } from "../docgen";
import subpoenaDebtorTemplate from "@/data/doc_templates/subpoena-debtor.txt?raw";
import subpoenaBankTemplate   from "@/data/doc_templates/subpoena-bank.txt?raw";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

function parseAmount(val: unknown): number {
  const n = parseFloat(String(val ?? 0).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

// ── localStorage keys for bank info (collected via SubStep textInputs) ───────

export const BANK_STORAGE_KEYS = {
  name:    "recourse_bank_name",
  address: "recourse_bank_address",
  city:    "recourse_bank_city",
  zip:     "recourse_bank_zip",
} as const;

// ── Shared overrides ──────────────────────────────────────────────────────────

const commonOverrides = {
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

  COURT_BOROUGH: (a: QuestionnaireAnswers) =>
    String(a.CLAIMENT_BOROUGH_CITY ?? "").trim() || "New York County",

  // Bank information — collected during the "Find the Money" step
  BANK_NAME:         () => localStorage.getItem(BANK_STORAGE_KEYS.name)    ?? "[Bank Name]",
  BANK_ADDRESS:      () => localStorage.getItem(BANK_STORAGE_KEYS.address) ?? "[Bank Address]",
  BANK_BOROUGH_CITY: () => localStorage.getItem(BANK_STORAGE_KEYS.city)    ?? "[Borough/City]",
  BANK_ZIP:          () => localStorage.getItem(BANK_STORAGE_KEYS.zip)     ?? "[ZIP]",
};

export const subpoenaDebtorConfig: DocGenConfig = {
  id:          "subpoena-debtor",
  name:        "Information Subpoena (Debtor)",
  description: "Information Subpoena served on the judgment debtor to compel disclosure of bank account information.",
  template:    subpoenaDebtorTemplate,
  overrides:   commonOverrides,
};

export const subpoenaBankConfig: DocGenConfig = {
  id:          "subpoena-bank",
  name:        "Information Subpoena (Bank)",
  description: "Information Subpoena served on the debtor's bank to compel disclosure of account details.",
  template:    subpoenaBankTemplate,
  overrides:   commonOverrides,
};
