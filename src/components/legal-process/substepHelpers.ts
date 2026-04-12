import type { SubStep } from "./types";

// ─── Trial outcome flags ──────────────────────────────────────────────────────

/**
 * Persists the trial result for a given templateId so the "Get My Money"
 * page knows whether to unlock the collection workflow.
 */
export function setTrialOutcome(templateId: string, won: boolean) {
  localStorage.setItem(
    `recourse_trial_outcome_${templateId}`,
    JSON.stringify({ trial_over: true, trial_won: won }),
  );
}

export function getTrialOutcome(templateId: string): { trial_over: boolean; trial_won: boolean } {
  try {
    const raw = localStorage.getItem(`recourse_trial_outcome_${templateId}`);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { trial_over: false, trial_won: false };
}

/**
 * Marks a SubStep as the "after all ticks" action for a BigStep.
 * The substep is only revealed once every regular substep is checked,
 * and completing it (e.g. saving a date) unlocks the next phase.
 *
 * @example
 * afterAllTicks: AfterAllTicks(AskDate("filing-date", "When did you file?", "filing"))
 */
export function AfterAllTicks(substep: SubStep): SubStep {
  return substep;
}

/**
 * Creates a SubStep that renders an inline date picker and saves the chosen
 * date to the Timeline under the given LegalEventId.
 *
 * @param id            Unique substep id
 * @param title         Heading shown to the user (e.g. "When did you file?")
 * @param timelineEvent LegalEventId to record (e.g. "filing", "hearing")
 * @param body          Optional instruction text shown beneath the title
 *
 * @example
 * AskDate("filing-date", "When did you file?", "filing")
 * AskDate("hearing-date", "What is your hearing date?", "hearing")
 */
export function AskDate(
  id:            string,
  title:         string,
  timelineEvent: string,
  body          = "Record this date in your timeline to track deadlines automatically."
): SubStep {
  return { id, title, body, dateInput: { label: title, timelineEvent } };
}
