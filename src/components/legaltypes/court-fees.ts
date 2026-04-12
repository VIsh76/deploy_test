import courtFeesData from "../../data/court-fees.json";
import type { CaseTypeId } from "./case-type";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CourtFees = {
  /** Two-letter state abbreviation (e.g. "NY"). */
  state:             string;
  /** Case type this fee schedule applies to. */
  case_type:         CaseTypeId;
  /** Minimum claim amount eligible for this fee tier (in USD). */
  min_claim_amount:  number;
  /** Maximum claim amount eligible for this fee tier (in USD). null = no cap. */
  max_claim_amount:  number | null;
  /** Filing fee in USD. */
  filing_fee:        number;
};

// ─── Data ─────────────────────────────────────────────────────────────────────

export const courtFees = courtFeesData as CourtFees[];

/**
 * Returns fee schedules matching the given state and case type.
 * If claimAmount is provided, further filters to tiers that cover that amount.
 */
export function getCourtFees(
  state: string,
  caseType: CaseTypeId,
  claimAmount?: number
): CourtFees[] {
  return courtFees.filter((f) => {
    if (f.state.toUpperCase() !== state.toUpperCase()) return false;
    if (f.case_type !== caseType) return false;
    if (claimAmount !== undefined) {
      if (claimAmount < f.min_claim_amount) return false;
      if (f.max_claim_amount !== null && claimAmount > f.max_claim_amount) return false;
    }
    return true;
  });
}
