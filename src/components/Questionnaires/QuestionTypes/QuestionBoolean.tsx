import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import type { QuestionField } from "../types";

/**
 * QUESTION TYPE: Boolean (Yes / No)
 *
 * Renders as two large tappable cards, consistent with the existing
 * IntakeOption visual language.
 *
 * Can be overridden via field.options to use custom labels/descriptions,
 * e.g. "I do" / "I don't" instead of "Yes" / "No".
 */

interface Props {
  field: QuestionField;
  value: boolean | undefined;
  onChange: (value: boolean) => void;
  error?: string;
}

const QuestionBoolean = ({ field, value, onChange, error }: Props) => {
  const options = field.options ?? [
    { value: "true",  label: "Yes" },
    { value: "false", label: "No" },
  ];

  return (
    <div className={cn("grid gap-3", options.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
      {options.map((opt) => {
        const optBool = opt.value === "true";
        const isSelected = value === optBool;

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(optBool)}
            className={cn(
              "w-full text-left p-4 rounded-xl border-2 transition-all duration-150",
              "hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20",
              isSelected ? "border-primary bg-primary/5" : "border-border bg-card",
              error && !isSelected && "border-destructive/40"
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all",
                  isSelected ? "border-primary bg-primary" : "border-muted-foreground/30"
                )}
              >
                {isSelected && <Check className="w-3 h-3 text-primary-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <span className={cn("font-semibold text-foreground block", isSelected && "text-primary")}>
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="text-sm text-muted-foreground mt-0.5 block">{opt.description}</span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default QuestionBoolean;
