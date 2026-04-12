import courtsData from "../../data/courts.json";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CourtType =
  | "civil"
  | "small_claims"
  | "housing"
  | "landlord_tenant";

export type CourtPhones = {
  general_information?:                    string;
  general_information_civil_small_claims?: string;
  general_information_landlord_tenant?:    string;
  clerk_of_county?:                        string;
  civil_court_clerk?:                      string;
  special_term_motions?:                   string;
  landlord_tenant_clerk?:                  string;
  small_claims_clerk?:                     string | string[];
};

export type Courthouse = {
  id:      string;
  name:    string;
  county:  string;
  borough: string;
  address: string;
  types:   CourtType[];
  phones:  CourtPhones;
  source:  string;
  website: string;
};

// ─── Data ─────────────────────────────────────────────────────────────────────

const courts = courtsData as Courthouse[];

// ─── Selector ─────────────────────────────────────────────────────────────────

export type SelectCourthousesOptions = {
  /** One or more counties to match (case-insensitive). */
  counties: string | string[];
  /** Optional court type(s) to filter by. */
  types?: CourtType | CourtType[];
};

/**
 * Returns courthouses matching the given county/counties and optional type(s).
 *
 * @example
 * selectCourthouses({ counties: "Kings" })
 * selectCourthouses({ counties: ["Kings", "Queens"], types: "small_claims" })
 * selectCourthouses({ counties: "Bronx", types: ["civil", "housing"] })
 */
export function selectCourthouses({
  counties,
  types,
}: SelectCourthousesOptions): Courthouse[] {
  const countyList = (Array.isArray(counties) ? counties : [counties]).map(
    (c) => c.toLowerCase()
  );
  const typeList = types
    ? Array.isArray(types) ? types : [types]
    : null;

  return courts.filter((court) => {
    const countyMatch = countyList.includes(court.county.toLowerCase());
    if (!countyMatch) return false;
    if (!typeList) return true;
    return typeList.some((t) => court.types.includes(t));
  });
}
