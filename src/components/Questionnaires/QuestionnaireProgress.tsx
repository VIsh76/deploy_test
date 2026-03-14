import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import type { QuestionnaireStep } from "./types";

/**
 * QUESTIONNAIRE PROGRESS
 *
 * - Progress bar: fills from 1/total on step 1 to 100% on last step
 * - Desktop dots: step number (or checkmark when done) + label below
 * - Mobile: "Step 2 of 7 — Your info" text
 */

interface Props {
  steps: QuestionnaireStep[];
  currentStepIndex: number; // 0-based
  className?: string;
}

const QuestionnaireProgress = ({ steps, currentStepIndex, className }: Props) => {
  // 1-indexed fill: step 1 → 1/total, last step → 100%
  const pct = Math.round(((currentStepIndex + 1) / steps.length) * 100);

  return (
    <div className={cn("space-y-4", className)}>

      {/* ── Progress bar ─────────────────────────────────── */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-muted-foreground">
            Step {currentStepIndex + 1} of {steps.length}
          </span>
          <span className="text-xs font-semibold text-primary">
            {pct}%
          </span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* ── Step dots — desktop only ──────────────────────── */}
      <div className="hidden sm:flex items-start justify-between">
        {steps.map((step, idx) => {
          const isComplete = idx < currentStepIndex;
          const isCurrent  = idx === currentStepIndex;

          return (
            <div key={step.id} className="flex flex-col items-center gap-1.5 flex-1">

              {/* Connector line + dot row */}
              <div className="relative w-full flex items-center justify-center">
                {/* Left connector */}
                {idx > 0 && (
                  <div
                    className={cn(
                      "absolute right-1/2 top-1/2 -translate-y-1/2 h-0.5 w-full",
                      isComplete || isCurrent ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}

                {/* Dot */}
                <div
                  className={cn(
                    "relative z-10 w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-200",
                    isComplete
                      ? "bg-primary border-primary"
                      : isCurrent
                      ? "bg-background border-primary ring-4 ring-primary/20"
                      : "bg-background border-muted-foreground/30"
                  )}
                >
                  {isComplete ? (
                    <Check className="w-3.5 h-3.5 text-primary-foreground" />
                  ) : (
                    <span
                      className={cn(
                        "text-[11px] font-bold leading-none",
                        isCurrent ? "text-primary" : "text-muted-foreground/50"
                      )}
                    >
                      {idx + 1}
                    </span>
                  )}
                </div>
              </div>

              {/* Label */}
              <span
                className={cn(
                  "text-[10px] font-semibold text-center leading-tight max-w-[64px]",
                  isCurrent  ? "text-primary" :
                  isComplete ? "text-foreground" :
                               "text-muted-foreground/40"
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── Mobile fallback ───────────────────────────────── */}
      <p className="sm:hidden text-xs font-semibold text-muted-foreground">
        {steps[currentStepIndex]?.label}
      </p>

    </div>
  );
};

export default QuestionnaireProgress;
