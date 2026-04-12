import legalEventsData from "../../data/legal-events.json";

// ─── Types ────────────────────────────────────────────────────────────────────

export type LegalEventId =
  | "START"
  | "incident"
  | "filing"
  | "serving_notice"
  | "hearing"
  | "judgement"
  | "judgement_notice"
  | "defandant_appeal"
  | "claimant_appeal"
  | "judgement_validity"
  | "debtor_pays"
  | "file_satisfaction"
  | "serving_subpoena"
  | "serving_subpoena_bank"
  | "END";

export type LegalEvent = {
  /** Identifier corresponding to the stage in the legal process. */
  id:          LegalEventId;
  /** Human-readable label. */
  label:       string;
  /** Short description of what this event represents. */
  description: string;
  /** If true, this event is reserved for internal system use (START, END). */
  system_only: boolean;
  /** Source or reference URL for this event definition. */
  source:      string;
};

// ─── Data ─────────────────────────────────────────────────────────────────────

export const legalEvents = legalEventsData as LegalEvent[];

export function getLegalEvent(id: LegalEventId): LegalEvent | undefined {
  return legalEvents.find((e) => e.id === id);
}
