import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Save, Clock } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useQuestionnaire } from "./useQuestionnaire";
import QuestionnaireProgress from "./QuestionnaireProgress";
import QuestionStep from "./QuestionStep";
import type { QuestionnaireProps } from "./types";

/**
 * QUESTIONNAIRE — ROOT COMPONENT
 *
 * Pass devMode={true} to enable skip-validation and autofill.
 * Never pass devMode in production — it defaults to false.
 *
 * Usage (production):
 *   <Questionnaire template={t} onComplete={fn} />
 *
 * Usage (dev test page):
 *   <Questionnaire template={t} onComplete={fn} devMode />
 * 
 * 
 * 
 */

const Questionnaire = ({
  template,
  initialAnswers,
  onComplete,
  onSave,
  storageKey,
  devMode = false,
}: QuestionnaireProps & { devMode?: boolean }) => {
  const {
    answers,
    stepIndex,
    errors,
    lastSaved,
    currentStep,
    visibleQuestions,
    isLastStep,
    isFirstStep,
    updateAnswer,
    goNext,
    goBack,
  } = useQuestionnaire({ template, initialAnswers, storageKey, onSave, devMode });

  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [stepIndex]);

  const handleNext = () => {
    const ok = goNext();
    if (ok && isLastStep) onComplete(answers);
  };





  
  return (
    <div className="space-y-6" ref={topRef}>
      <QuestionnaireProgress
        steps={template.steps}
        currentStepIndex={stepIndex}
      />

      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">{currentStep?.label}</h1>
        {currentStep?.description && (
          <p className="text-sm text-muted-foreground">{currentStep.description}</p>
        )}
      </div>

      <div className="space-y-4">
        {visibleQuestions.map((field, i) => (
          <QuestionStep
            key={field.id}
            field={field}
            answers={answers}
            onChange={updateAnswer}
            error={errors[field.id]}
            autoFocus={i === 0}
          />
        ))}
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button variant="ghost" onClick={goBack} disabled={isFirstStep} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>

        {lastSaved && (
          <span className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            Saved {format(lastSaved, "h:mm a")}
          </span>
        )}

        <Button onClick={handleNext} className="gap-2">
          {isLastStep ? <><Save className="w-4 h-4" />Submit</> : <>Continue<ArrowRight className="w-4 h-4" /></>}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground/60 text-center pb-4">
        Your answers are saved automatically. Recourse does not provide legal advice.
      </p>
    </div>
  );
};

export default Questionnaire;
