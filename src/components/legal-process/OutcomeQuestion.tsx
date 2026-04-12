import { useNavigate, useParams, useLocation } from "react-router-dom";
import type { OutcomeBigStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import SubStepItem from "./SubStepItem";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  step:              OutcomeBigStep;
  answers:           QuestionnaireAnswers;
  selectedOutcome:   string | null;
  onSelect:          (value: string) => void;
  outcomeChecked:    number[];
  onOutcomeCheck:    (index: number, checked: boolean) => void;
  outcomeAfterSaved: boolean;
  onOutcomeAfterSave: () => void;
}

export default function OutcomeQuestion({
  step, answers, selectedOutcome, onSelect, outcomeChecked, onOutcomeCheck,
  outcomeAfterSaved, onOutcomeAfterSave,
}: Props) {
  const navigate               = useNavigate();
  const location               = useLocation();
  const { claimType = "" }     = useParams<{ claimType: string }>();
  const chosen = step.outcomes.find(o => o.value === selectedOutcome) ?? null;

  const allSubstepsChecked =
    chosen !== null && chosen.substeps.every((_, i) => outcomeChecked.includes(i));

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-foreground">{step.question}</p>

      <div className="flex flex-col gap-2">
        {step.outcomes.map(option => {
          const isSelected = selectedOutcome === option.value;
          return (
            <button
              key={option.value}
              onClick={() => onSelect(option.value)}
              className={`text-left px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-colors ${
                isSelected
                  ? "border-primary bg-primary/8 text-primary"
                  : "border-border bg-card text-foreground hover:border-primary/50"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="mt-2 space-y-3">
          <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
            {chosen.substeps.map((substep, i) => (
              <div key={substep.id} className="px-4">
                <SubStepItem
                  substep={substep}
                  answers={answers}
                  checked={outcomeChecked.includes(i)}
                  onChange={(c) => onOutcomeCheck(i, c)}
                />
              </div>
            ))}

            {/* Before continuing — shown once all substeps are checked */}
            {chosen.afterAllTicks && allSubstepsChecked && (
              <div className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-2">
                  Before continuing
                </p>
                <SubStepItem
                  substep={chosen.afterAllTicks}
                  answers={answers}
                  checked={outcomeAfterSaved}
                  onChange={() => {}}
                  onSaved={onOutcomeAfterSave}
                  noCheck
                />
              </div>
            )}
          </div>

          {chosen.cta && (
            <Button
              className="w-full gap-2"
              onClick={() =>
                navigate(
                  chosen.cta!.to.replace(":claimType", claimType),
                  { state: location.state },
                )
              }
            >
              {chosen.cta.label}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
