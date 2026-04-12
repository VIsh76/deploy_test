import { useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import type { SubStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import { loadTimeline, addEvent, saveTimeline } from "@/components/legaltypes/timeline";
import type { LegalEventId } from "@/components/legaltypes/legal-event";
import { ExternalLink, CheckCircle2, ArrowRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  substep:   SubStep;
  answers:   QuestionnaireAnswers;
  checked:   boolean;
  onChange:  (checked: boolean) => void;
  /** Called after a dateInput value is successfully saved to the timeline. */
  onSaved?:  () => void;
  /** When true, hides the checkbox (used for afterAllTicks items). */
  noCheck?:  boolean;
}

function resolve<T>(value: T | ((a: QuestionnaireAnswers) => T), answers: QuestionnaireAnswers): T {
  return typeof value === "function" ? (value as (a: QuestionnaireAnswers) => T)(answers) : value;
}

export default function SubStepItem({ substep, answers, checked, onChange, onSaved, noCheck }: Props) {
  const navigate           = useNavigate();
  const location           = useLocation();
  const { claimType = "" } = useParams<{ claimType: string }>();

  const title   = resolve(substep.title,   answers);
  const body    = resolve(substep.body,    answers);
  const warning = substep.warning ? resolve(substep.warning, answers) : null;
  const link    = substep.link    ? resolve(substep.link,    answers) : null;

  // ── Date input ──────────────────────────────────────────────────────────────
  const [dateValue, setDateValue] = useState(() => {
    if (!substep.dateInput) return "";
    const tl = loadTimeline();
    return tl?.events.find(e => e.legal_event === substep.dateInput!.timelineEvent)?.date ?? "";
  });
  const [dateSaved, setDateSaved] = useState(() => {
    if (!substep.dateInput) return false;
    const tl = loadTimeline();
    return tl?.events.some(e => e.legal_event === substep.dateInput!.timelineEvent) ?? false;
  });

  const handleSaveDate = () => {
    if (!dateValue || !substep.dateInput) return;
    const tl = loadTimeline();
    if (!tl) {
      console.warn("[SubStepItem] No timeline in storage — cannot record event.");
      return;
    }
    const updated = addEvent(tl, substep.dateInput.timelineEvent as LegalEventId, dateValue);
    saveTimeline(updated);
    setDateSaved(true);
    substep.dateInput.onSave?.();
    onSaved?.();
  };

  // ── Text inputs (saved to localStorage) ─────────────────────────────────────
  const [textValues, setTextValues] = useState<Record<string, string>>(() => {
    if (!substep.textInputs?.length) return {};
    const initial: Record<string, string> = {};
    for (const input of substep.textInputs) {
      initial[input.storageKey] = localStorage.getItem(input.storageKey) ?? "";
    }
    return initial;
  });

  const handleTextChange = (storageKey: string, value: string) => {
    localStorage.setItem(storageKey, value);
    setTextValues(prev => ({ ...prev, [storageKey]: value }));
  };

  // ── Generate doc → navigate to My Documents with this doc pre-selected ───────
  const handleGenerateDoc = () => {
    if (!substep.generateDoc) return;
    const { configId, templateId } = substep.generateDoc;
    const newState: Record<string, unknown> = { ...location.state as object, selectedDocId: configId };
    // Use extraTemplateId so we add to the document list rather than replacing the original claim's docs
    if (templateId) newState.extraTemplateId = templateId;
    navigate(`/intake/${claimType}/documents`, { state: newState });
  };

  return (
    <div className={`flex items-start gap-3 py-3 transition-opacity ${checked ? "opacity-50" : "opacity-100"}`}>
      {!noCheck && (
        <button
          onClick={() => onChange(!checked)}
          className={`mt-0.5 w-5 h-5 rounded border-2 shrink-0 flex items-center justify-center transition-colors ${
            checked
              ? "bg-primary border-primary"
              : "border-muted-foreground/40 hover:border-primary"
          }`}
          aria-label={checked ? "Mark incomplete" : "Mark complete"}
        >
          {checked && (
            <svg className="w-3 h-3 text-primary-foreground" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      )}

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold text-foreground ${checked ? "line-through" : ""}`}>
          {title}
        </p>
        <div className="text-sm text-muted-foreground mt-0.5 leading-relaxed whitespace-pre-line">{body}</div>

        {warning && (
          <p className="text-sm font-semibold text-red-600 dark:text-red-400 mt-1.5 leading-relaxed">
            ⚠ {warning}
          </p>
        )}

        {/* Text inputs (saved to localStorage) */}
        {substep.textInputs && substep.textInputs.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2">
            {substep.textInputs.map(input => (
              <div key={input.storageKey} className="flex flex-col gap-0.5">
                <label className="text-xs font-semibold text-muted-foreground">{input.label}</label>
                <input
                  type="text"
                  value={textValues[input.storageKey] ?? ""}
                  placeholder={input.placeholder}
                  onChange={e => handleTextChange(input.storageKey, e.target.value)}
                  className="text-sm border border-border rounded-md px-2 py-1 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            ))}
          </div>
        )}

        {/* Date input */}
        {substep.dateInput && (
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <input
              type="date"
              value={dateValue}
              onChange={(e) => { setDateValue(e.target.value); setDateSaved(false); }}
              className="text-sm border border-border rounded-md px-2 py-1 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={handleSaveDate}
              disabled={!dateValue}
              className="text-sm font-semibold px-3 py-1 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              {dateSaved ? "Update date" : "Save to timeline"}
            </button>
            {dateSaved && (
              <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        )}

        {/* Open in My Documents (pre-selects this document) */}
        {substep.generateDoc && (
          <Button size="sm" variant="outline" className="mt-3 gap-2" onClick={handleGenerateDoc}>
            <FileText className="w-4 h-4" />
            {substep.generateDoc.buttonLabel ?? "Open in My Documents"}
          </Button>
        )}

        {/* Navigation CTA button */}
        {substep.cta && (
          <Button
            size="sm"
            className="mt-3 gap-2"
            onClick={() =>
              navigate(
                substep.cta!.to.replace(":claimType", claimType),
                { state: location.state },
              )
            }
          >
            {substep.cta.label}
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}

        {link && (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
          >
            {link.label}
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}
