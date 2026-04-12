import { useState } from "react";
import type { BigStep } from "./types";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import SubStepItem from "./SubStepItem";
import OutcomeQuestion from "./OutcomeQuestion";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  step:               BigStep;
  stepNumber:         number;
  answers:            QuestionnaireAnswers;
  checked:            number[];
  onCheck:            (index: number, checked: boolean) => void;
  afterChecked:       boolean;
  onAfterCheck:       () => void;
  selectedOutcome:    string | null;
  onSelectOutcome:    (value: string) => void;
  outcomeChecked:     number[];
  onOutcomeCheck:     (index: number, checked: boolean) => void;
  /** Whether the selected outcome's afterAllTicks has been saved. */
  outcomeAfterSaved:  boolean;
  onOutcomeAfterSave: () => void;
  isLast:             boolean;
  onNext:             (skip?: number) => void;
}

export default function BigStepCard({
  step, stepNumber, answers, checked, onCheck,
  afterChecked, onAfterCheck,
  selectedOutcome, onSelectOutcome, outcomeChecked, onOutcomeCheck,
  outcomeAfterSaved, onOutcomeAfterSave,
  isLast, onNext,
}: Props) {
  const [isOpen, setIsOpen] = useState(true);

  const substeps   = step.kind === "steps" ? step.substeps : [];
  const allChecked = substeps.length > 0 && substeps.every((_, i) => checked.includes(i));
  const Icon       = step.icon ?? null;

  const handleNext = () => {
    if (step.kind === "steps") step.onComplete?.();
    onNext();
  };

  // afterAllTicks is resolved when there is none, or when it has been acted on
  const hasAfter      = step.kind === "steps" && !!step.afterAllTicks;
  const afterResolved = !hasAfter || afterChecked;

  // Gate: all substeps ticked AND afterAllTicks resolved
  const phaseComplete = allChecked && afterResolved;

  // For outcome steps: whether the selected outcome's afterAllTicks is done
  const chosen = step.kind === "outcome"
    ? step.outcomes.find(o => o.value === selectedOutcome) ?? null
    : null;
  const allOutcomeChecked = chosen
    ? chosen.substeps.every((_, i) => outcomeChecked.includes(i))
    : false;
  const outcomeAfterDone = !chosen?.afterAllTicks || (allOutcomeChecked && outcomeAfterSaved);

  return (
    <div className="premium-card space-y-1">
      {/* Phase header — click to toggle */}
      <button
        onClick={() => setIsOpen(o => !o)}
        className="w-full flex items-center gap-3 mb-1 text-left"
      >
        <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
          {Icon ? <Icon className="w-4 h-4" /> : stepNumber}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-foreground">{step.title}</h2>
          {step.description && (
            <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
          )}
        </div>
        {phaseComplete
          ? <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          : isOpen
            ? <ChevronUp   className="w-4 h-4 text-muted-foreground shrink-0" />
            : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        }
      </button>

      {/* Collapsible body — regular steps */}
      {isOpen && step.kind === "steps" && (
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

          {/* afterAllTicks — only shown once every substep is checked */}
          {step.afterAllTicks && allChecked && (
            <div className="pt-3 pb-1">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-2">
                Before continuing
              </p>
              <SubStepItem
                substep={step.afterAllTicks}
                answers={answers}
                checked={afterChecked}
                onChange={() => {}}
                onSaved={onAfterCheck}
                noCheck
              />
            </div>
          )}
        </div>
      )}

      {/* Outcome phase */}
      {isOpen && step.kind === "outcome" && (
        <OutcomeQuestion
          step={step}
          answers={answers}
          selectedOutcome={selectedOutcome}
          onSelect={(value) => { step.onSelect?.(value); onSelectOutcome(value); }}
          outcomeChecked={outcomeChecked}
          onOutcomeCheck={onOutcomeCheck}
          outcomeAfterSaved={outcomeAfterSaved}
          onOutcomeAfterSave={onOutcomeAfterSave}
        />
      )}

      {/* Next Phase — outcome steps */}
      {isOpen && step.kind === "outcome" && !isLast && selectedOutcome && (() => {
        if (chosen?.terminal !== false) return null;
        return (
          <div className="pt-4">
            {outcomeAfterDone ? (
              <Button onClick={() => onNext(chosen?.skipSteps)} className="gap-2">
                Next Phase
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">
                {!allOutcomeChecked
                  ? "Check all items above to continue to the next phase."
                  : "Complete the step above to continue."}
              </p>
            )}
          </div>
        );
      })()}

      {/* Next Phase — regular steps */}
      {isOpen && step.kind === "steps" && !isLast && (
        <div className="pt-4">
          {phaseComplete ? (
            <Button onClick={handleNext} className="gap-2">
              Next Phase
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              {!allChecked
                ? "Check all items above to continue to the next phase."
                : "Complete the step above to continue."}
            </p>
          )}
        </div>
      )}

      {/* Completion indicator for last regular step */}
      {isOpen && step.kind === "steps" && isLast && phaseComplete && (
        <div className="pt-4 flex items-center gap-2 text-success text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          {step.completionMessage ?? "All done!"}
        </div>
      )}
    </div>
  );
}
