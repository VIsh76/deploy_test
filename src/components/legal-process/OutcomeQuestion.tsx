import type { OutcomeBigStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import SubStepItem from "./SubStepItem";

interface Props {
  step:           OutcomeBigStep;
  answers:        QuestionnaireAnswers;
  selectedOutcome: string | null;
  onSelect:        (value: string) => void;
  outcomeChecked:  number[];
  onOutcomeCheck:  (index: number, checked: boolean) => void;
}

export default function OutcomeQuestion({
  step, answers, selectedOutcome, onSelect, outcomeChecked, onOutcomeCheck,
}: Props) {
  const chosen = step.outcomes.find(o => o.value === selectedOutcome) ?? null;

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
        <div className="mt-2 divide-y divide-border border border-border rounded-xl overflow-hidden">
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
        </div>
      )}
    </div>
  );
}
