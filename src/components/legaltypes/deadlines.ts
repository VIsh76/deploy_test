import deadlinesData from "../../data/deadlines.json";
import type { CaseTypeId }   from "./case-type";
import type { LegalEventId } from "./legal-event";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Deadline = {
  /** Two-letter state abbreviation (e.g. "NY"). */
  state:             string;
  /** Case type this deadline applies to. */
  case_type:         CaseTypeId;
  /** The event that starts the deadline clock. */
  start_legal_event: LegalEventId;
  /** The event that must occur before the deadline expires. */
  end_legal_event:   LegalEventId;
  /**
   * If true, missing this deadline has a hard consequence (e.g. dismissal).
   * If false, the deadline is advisory or has softer consequences.
   */
  strict:            boolean;
  /** Number of days allowed (mutually exclusive with weeks/months/years). */
  days:              number | null;
  /** Number of weeks allowed. */
  weeks:             number | null;
  /** Number of months allowed. */
  months:            number | null;
  /** Number of years allowed. */
  years:             number | null;
  /** Human-readable description of this deadline rule. */
  description:       string;
};

// ─── Data ─────────────────────────────────────────────────────────────────────

export const deadlines = deadlinesData as Deadline[];

/**
 * Returns deadlines matching the given state and case type.
 * Optionally filter by the event that starts the deadline clock.
 */
export function getDeadlines(
  state:       string,
  caseType:    CaseTypeId,
  startEvent?: LegalEventId
): Deadline[] {
  return deadlines.filter((d) => {
    if (d.state.toUpperCase() !== state.toUpperCase()) return false;
    if (d.case_type !== caseType) return false;
    if (startEvent && d.start_legal_event !== startEvent) return false;
    return true;
  });
}
