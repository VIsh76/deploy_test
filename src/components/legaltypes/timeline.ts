import type { CaseTypeId }           from "./case-type";
import type { LegalEventId }         from "./legal-event";
import type { Deadline }             from "./deadlines";
import type { QuestionnaireAnswers }  from "@/components/Questionnaires/types";
import { getDeadlines }              from "./deadlines";

// ─── Types ────────────────────────────────────────────────────────────────────

/** A single (LegalEvent, date) pair representing an event that has occurred. */
export type TimelineEntry = {
  legal_event: LegalEventId;
  /** ISO date string — YYYY-MM-DD */
  date:        string;
};

/**
 * A Deadline enriched with its computed due date.
 * Carries the full Deadline rule (start/end events, strict, duration)
 * plus the concrete date by which end_legal_event must occur.
 */
export type TimelineDeadline = Deadline & {
  /** Computed ISO date by which end_legal_event must occur — YYYY-MM-DD. */
  due_date: string;
};

export type Timeline = {
  case_type: CaseTypeId;
  /** Ordered list of events that have occurred. */
  events:    TimelineEntry[];
  /**
   * Active deadlines derived from the Deadline database.
   * Each entry is a full Deadline rule with an additional computed due_date.
   * A deadline is removed when its end_legal_event is added as an event.
   */
  deadlines: TimelineDeadline[];
};

// ─── Storage ──────────────────────────────────────────────────────────────────

export const TIMELINE_STORAGE_KEY = "RECOURSE_TIMELINE";

export function saveTimeline(timeline: Timeline): void {
  try {
    localStorage.setItem(TIMELINE_STORAGE_KEY, JSON.stringify(timeline));
  } catch {}
}

export function loadTimeline(): Timeline | null {
  try {
    const raw = localStorage.getItem(TIMELINE_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Timeline;
  } catch {}
  return null;
}

export function clearTimeline(): void {
  localStorage.removeItem(TIMELINE_STORAGE_KEY);
}

/**
 * Removes the deadline whose end_legal_event matches the given legalEvent.
 * Returns a new Timeline — does not save automatically.
 */
export function cancelDeadline(timeline: Timeline, legalEvent: LegalEventId): Timeline {
  return {
    ...timeline,
    deadlines: timeline.deadlines.filter(d => d.end_legal_event !== legalEvent),
  };
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function computeDueDate(base: Date, rule: Deadline): string {
  const target = new Date(base);
  if (rule.years  != null) target.setFullYear(target.getFullYear() + rule.years);
  if (rule.months != null) target.setMonth(target.getMonth()        + rule.months);
  if (rule.weeks  != null) target.setDate(target.getDate()          + rule.weeks * 7);
  if (rule.days   != null) target.setDate(target.getDate()          + rule.days);
  return target.toISOString().split("T")[0];
}

// ─── updateDeadlines ──────────────────────────────────────────────────────────

/**
 * Recomputes the deadlines list after an event is added.
 *
 * Rules applied in order:
 *   a. Remove any existing deadline whose end_legal_event matches addedEventId
 *      (the deadline has been fulfilled — the event has now occurred).
 *   b. Query the Deadline database for rules where start_legal_event ===
 *      addedEventId; for each, compute due_date = addedDate + duration and
 *      append a full TimelineDeadline to the list.
 *
 * Called automatically by addEvent — can also be called directly if needed.
 */
export function updateDeadlines(
  timeline:     Timeline,
  addedEventId: LegalEventId,
  addedDate:    string
): Timeline {
  // a. Remove deadlines whose end event has now occurred,
  //    AND remove any previously computed deadlines triggered by this start event
  //    (they will be recomputed fresh below, preventing duplicates on re-calls).
  const remaining = timeline.deadlines.filter(
    (d) => d.end_legal_event !== addedEventId && d.start_legal_event !== addedEventId
  );

  // b. Find DB rules triggered by the added event and compute their due dates
  const base      = new Date(addedDate);
  const triggered = getDeadlines("NY", timeline.case_type, addedEventId);

  const newDeadlines: TimelineDeadline[] = triggered.map((rule) => ({
    ...rule,
    due_date: computeDueDate(base, rule),
  }));

  return { ...timeline, deadlines: [...remaining, ...newDeadlines] };
}

// ─── addEvent ─────────────────────────────────────────────────────────────────

/**
 * Returns a new Timeline with the event recorded and deadlines recomputed.
 *
 * - START and END are system-only and cannot be added manually.
 * - If the event already exists, its date is updated in place.
 * - updateDeadlines is called automatically after every successful addition.
 * - Console warning if the same LegalEventId appears in both events and
 *   deadlines after the update (sanity check).
 */
export function addEvent(
  timeline:   Timeline,
  legalEvent: LegalEventId,
  date:       string
): Timeline {
  if (legalEvent === "START" || legalEvent === "END") {
    console.warn(`[Timeline] "${legalEvent}" is system-only and cannot be added via addEvent.`);
    return timeline;
  }

  // Add or update the event entry
  const exists        = timeline.events.some((e) => e.legal_event === legalEvent);
  const updatedEvents = exists
    ? timeline.events.map((e) =>
        e.legal_event === legalEvent ? { ...e, date } : e
      )
    : [...timeline.events, { legal_event: legalEvent, date }];

  let updated: Timeline = { ...timeline, events: updatedEvents };

  // Recompute deadlines based on the newly added event
  updated = updateDeadlines(updated, legalEvent, date);

  // Sanity check: an event cannot simultaneously be a pending deadline
  const eventIds    = new Set(updated.events.map((e) => e.legal_event));
  const conflicting = updated.deadlines
    .filter((d) => eventIds.has(d.end_legal_event))
    .map((d) => d.end_legal_event);

  if (conflicting.length > 0) {
    console.warn(
      `[Timeline] Sanity check — these LegalEvents appear in both events and active deadlines:`,
      conflicting
    );
  }

  return updated;
}

// ─── createTimeline ───────────────────────────────────────────────────────────

/**
 * Builds the initial Timeline from questionnaire answers.
 *
 * Seeds the timeline with an "incident" event at Date_of_Occurrence_or_Transaction,
 * which automatically triggers updateDeadlines for that event type.
 *
 * @example
 * const tl = createTimeline(answers, "small_claim");
 * saveTimeline(tl);
 */
/** Safely converts a Date object or ISO string from answers into YYYY-MM-DD. */
function toISODateString(value: unknown): string {
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? "" : value.toISOString().split("T")[0];
  }
  if (typeof value === "string" && value) {
    const d = new Date(value);
    return isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
  }
  return "";
}

export function createTimeline(
  answers:  QuestionnaireAnswers,
  caseType: CaseTypeId
): Timeline {
  const incidentDate = toISODateString(answers["Date_of_Occurrence_or_Transaction"]);

  let timeline: Timeline = {
    case_type: caseType,
    events:    [],
    deadlines: [],
  };

  if (incidentDate) {
    timeline = addEvent(timeline, "incident", incidentDate);
  }

  return timeline;
}
