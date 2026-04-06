import type { SubStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import { ExternalLink } from "lucide-react";

interface Props {
  substep:  SubStep;
  answers:  QuestionnaireAnswers;
  checked:  boolean;
  onChange: (checked: boolean) => void;
}

function resolve<T>(value: T | ((a: QuestionnaireAnswers) => T), answers: QuestionnaireAnswers): T {
  return typeof value === "function" ? (value as (a: QuestionnaireAnswers) => T)(answers) : value;
}

export default function SubStepItem({ substep, answers, checked, onChange }: Props) {
  const title = resolve(substep.title, answers);
  const body  = resolve(substep.body,  answers);
  const link  = substep.link ? resolve(substep.link, answers) : null;

  return (
    <div className={`flex items-start gap-3 py-3 transition-opacity ${checked ? "opacity-50" : "opacity-100"}`}>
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

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold text-foreground ${checked ? "line-through" : ""}`}>
          {title}
        </p>
        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{body}</p>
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
