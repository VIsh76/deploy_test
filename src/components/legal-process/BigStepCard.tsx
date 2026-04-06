import type { BigStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import SubStepItem from "./SubStepItem";
import OutcomeQuestion from "./OutcomeQuestion";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2 } from "lucide-react";

interface Props {
  step:           BigStep;
  stepNumber:     number;
  answers:        QuestionnaireAnswers;
  checked:        number[];
  onCheck:        (index: number, checked: boolean) => void;
  selectedOutcome: string | null;
  onSelectOutcome: (value: string) => void;
  outcomeChecked:  number[];
  onOutcomeCheck:  (index: number, checked: boolean) => void;
  isLast:         boolean;
  onNext:         () => void;
}

export default function BigStepCard({
  step, stepNumber, answers, checked, onCheck,
  selectedOutcome, onSelectOutcome, outcomeChecked, onOutcomeCheck,
  isLast, onNext,
}: Props) {
  const substeps = step.kind === "steps" ? step.substeps : [];
  const allChecked = substeps.length > 0 && substeps.every((_, i) => checked.includes(i));

  return (
    <div className="premium-card space-y-1">
      {/* Phase header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
          {stepNumber}
        </div>
        <div>
          <h2 className="text-base font-bold text-foreground">{step.title}</h2>
          {step.kind === "steps" && step.description && (
            <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
          )}
        </div>
      </div>

      {/* Substeps (regular) */}
      {step.kind === "steps" && (
        <div className="divide-y divide-border">
          {substeps.map((substep, i) => (
            <SubStepItem
              key={substep.id}
              substep={substep}
              answers={answers}
              checked={checked.includes(i)}
              onChange={(c) => onCheck(i, c)}
            />
          ))}
        </div>
      )}

      {/* Outcome phase */}
      {step.kind === "outcome" && (
        <OutcomeQuestion
          step={step}
          answers={answers}
          selectedOutcome={selectedOutcome}
          onSelect={onSelectOutcome}
          outcomeChecked={outcomeChecked}
          onOutcomeCheck={onOutcomeCheck}
        />
      )}

      {/* Next phase button (regular steps only, not last) */}
      {step.kind === "steps" && !isLast && (
        <div className="pt-4">
          {allChecked ? (
            <Button onClick={onNext} className="gap-2">
              Next Phase
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              Check all items above to continue to the next phase.
            </p>
          )}
        </div>
      )}

      {/* Completion indicator for last regular step */}
      {step.kind === "steps" && isLast && allChecked && (
        <div className="pt-4 flex items-center gap-2 text-success text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          All done!
        </div>
      )}
    </div>
  );
}
