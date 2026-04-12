import caseTypesData from "../../data/case-types.json";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CaseTypeId =
  | "civil"
  | "small_claim"
  | "housing"
  | "landlord_tenant";

export type CaseType = {
  /** Unique identifier for the case type. */
  id:            CaseTypeId;
  /** Human-readable label. */
  label:         string;
  /** Annual interest rate applied to judgements (as a decimal, e.g. 0.09 = 9%). */
  interest_rate: number;
};

// ─── Data ─────────────────────────────────────────────────────────────────────

export const caseTypes = caseTypesData as CaseType[];

export function getCaseType(id: CaseTypeId): CaseType | undefined {
  return caseTypes.find((c) => c.id === id);
}
