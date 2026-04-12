import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Clock, AlertTriangle, CheckCircle2, Scale, Banknote, FolderOpen } from "lucide-react";
import { loadTimeline }  from "@/components/legaltypes/timeline";
import type { Timeline, TimelineEntry, TimelineDeadline } from "@/components/legaltypes/timeline";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import { legalEvents }  from "@/components/legaltypes/legal-event";
import type { LegalEventId } from "@/components/legaltypes/legal-event";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function eventLabel(id: LegalEventId): string {
  return legalEvents.find((e) => e.id === id)?.label
    ?? id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// ─── ShowTimeLine ─────────────────────────────────────────────────────────────

function ShowTimeLine({ events }: { events: TimelineEntry[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic">No events recorded yet.</p>
    );
  }

  const sorted = [...events].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <ol className="relative border-l border-border ml-3 space-y-0">
      {sorted.map((entry, i) => (
        <li key={entry.legal_event} className="mb-6 ml-6">
          {/* dot */}
          <span className="absolute -left-[11px] flex h-5 w-5 items-center justify-center rounded-full bg-primary ring-4 ring-background">
            <CheckCircle2 className="w-3 h-3 text-primary-foreground" />
          </span>

          <p className="text-xs text-muted-foreground font-mono mb-0.5">
            {formatDate(entry.date)}
            {i === sorted.length - 1 && (
              <span className="ml-2 text-primary font-semibold">← latest</span>
            )}
          </p>
          <p className="text-sm font-semibold text-foreground">
            {eventLabel(entry.legal_event)}
          </p>
        </li>
      ))}
    </ol>
  );
}

// ─── ShowDeadLine ─────────────────────────────────────────────────────────────

function ShowDeadLine({
  deadline,
  events,
}: {
  deadline: TimelineDeadline;
  events:   TimelineEntry[];
}) {
  const today     = new Date();
  const dueDate   = new Date(deadline.due_date + "T00:00:00");
  const isOverdue = today > dueDate;

  // Find the start event's date to compute progress
  const startEntry = events.find((e) => e.legal_event === deadline.start_legal_event);
  const startDate  = startEntry ? new Date(startEntry.date + "T00:00:00") : null;

  let progress = 0;
  if (startDate) {
    const total   = dueDate.getTime() - startDate.getTime();
    const elapsed = today.getTime()   - startDate.getTime();
    progress = total > 0 ? Math.min(100, Math.max(0, (elapsed / total) * 100)) : 100;
  }

  // Colour thresholds
  const isUrgent = !isOverdue && progress >= 75;
  const barColor  = isOverdue
    ? "bg-red-500"
    : isUrgent
      ? "bg-amber-500"
      : "bg-primary";
  const textColor = isOverdue
    ? "text-red-600 dark:text-red-400"
    : isUrgent
      ? "text-amber-600 dark:text-amber-400"
      : "text-foreground";

  // Days remaining
  const msLeft   = dueDate.getTime() - today.getTime();
  const daysLeft  = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {deadline.strict
            ? <AlertTriangle className={`w-4 h-4 shrink-0 ${isOverdue ? "text-red-500" : isUrgent ? "text-amber-500" : "text-muted-foreground"}`} />
            : <Clock        className="w-4 h-4 shrink-0 text-muted-foreground" />
          }
          <div className="min-w-0">
            <p className={`text-sm font-semibold truncate ${textColor}`}>
              {eventLabel(deadline.end_legal_event)}
            </p>
            <p className="text-xs text-muted-foreground">
              Triggered by: {eventLabel(deadline.start_legal_event)}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          {isOverdue ? (
            <span className="text-xs font-bold text-red-600 dark:text-red-400">Overdue</span>
          ) : (
            <span className={`text-xs font-bold ${isUrgent ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
              {daysLeft} day{daysLeft !== 1 ? "s" : ""} left
            </span>
          )}
          <p className="text-xs text-muted-foreground">Due {formatDate(deadline.due_date)}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Duration label */}
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{startEntry ? formatDate(startEntry.date) : "Start: unknown"}</span>
        <span>{formatDate(deadline.due_date)}</span>
      </div>

      {/* Strict badge + description */}
      <div className="flex items-start gap-2 pt-0.5">
        {deadline.strict && (
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
            Strict
          </span>
        )}
        <p className="text-xs text-muted-foreground leading-relaxed">{deadline.description}</p>
      </div>
    </div>
  );
}

// ─── ShowDeadLines ────────────────────────────────────────────────────────────

function ShowDeadLines({
  deadlines,
  events,
}: {
  deadlines: TimelineDeadline[];
  events:    TimelineEntry[];
}) {
  if (deadlines.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic">No active deadlines.</p>
    );
  }

  // Sort: overdue first, then by closest due date
  const sorted = [...deadlines].sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
  );

  return (
    <div className="space-y-3">
      {sorted.map((d) => (
        <ShowDeadLine
          key={`${d.start_legal_event}-${d.end_legal_event}`}
          deadline={d}
          events={events}
        />
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface LocationState {
  answers:    QuestionnaireAnswers;
  templateId: string;
}

export default function MyTimelinePage() {
  const location              = useLocation();
  const navigate              = useNavigate();
  const { claimType }         = useParams<{ claimType: string }>();
  const state                 = location.state as LocationState | null;

  const timeline: Timeline | null = loadTimeline();

  const goBackToLegalProcess = () =>
    navigate(`/intake/${claimType}/legal-process`, { state });

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-3xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <nav className="flex items-center gap-1">
            <button
              onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <Scale className="w-4 h-4" />
              Legal Process
            </button>
            <span className="text-muted-foreground/40">|</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground px-2">
              <CalendarClock className="w-4 h-4 text-primary" />
              My Timeline
            </span>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/getmymoney`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <Banknote className="w-4 h-4" />
              Get My Money
            </button>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/documents`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <FolderOpen className="w-4 h-4" />
              My Documents
            </button>
          </nav>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div className="container max-w-3xl py-8 space-y-10">

        {!timeline ? (
          <div className="text-center py-16 space-y-2">
            <p className="text-foreground font-semibold">No timeline found.</p>
            <p className="text-sm text-muted-foreground">
              Complete the intake questionnaire to generate your timeline.
            </p>
          </div>
        ) : (
          <>
            {/* ── Events ──────────────────────────────────────────────── */}
            <section className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">Case Events</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Key dates recorded in your case so far.
                </p>
              </div>
              <ShowTimeLine events={timeline.events} />
            </section>

            {/* ── Deadlines ───────────────────────────────────────────── */}
            <section className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">Active Deadlines</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Dates you must act before. Strict deadlines may result in dismissal if missed.
                </p>
              </div>
              <ShowDeadLines
                deadlines={timeline.deadlines}
                events={timeline.events}
              />
            </section>
          </>
        )}

        <p className="text-xs text-muted-foreground text-center pt-4">
          Recourse is not a law firm and does not provide legal advice.
        </p>
      </div>
    </div>
  );
}
