import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import type { QuestionField, QuestionOption } from "../types";

/**
 * QUESTION TYPE: Select / Multiselect
 *
 * - "select"      → exactly one option can be active (radio behaviour)
 * - "multiselect" → any number of options can be active (checkbox behaviour)
 *
 * Both render as tappable cards to stay consistent with IntakeOption.
 * If a selected option carries triggerSubTemplate, the parent engine
 * reads that from the value and injects the sub-template questions.
 */

interface Props {
  field: QuestionField;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
  error?: string;
}

const QuestionSelect = ({ field, value, onChange, error }: Props) => {
  const options: QuestionOption[] = field.options ?? [];
  const isMulti = field.type === "multiselect";

  const isSelected = (opt: QuestionOption): boolean => {
    if (isMulti) return Array.isArray(value) && value.includes(opt.value);
    return value === opt.value;
  };

  const handleClick = (opt: QuestionOption) => {
    if (isMulti) {
      const current = Array.isArray(value) ? value : [];
      const next = current.includes(opt.value)
        ? current.filter((v) => v !== opt.value)
        : [...current, opt.value];
      onChange(next);
    } else {
      onChange(opt.value);
    }
  };

  // Determine grid layout: 2-col for short labels, 1-col for descriptions
  const hasDescriptions = options.some((o) => o.description);
  const gridClass = hasDescriptions ? "grid-cols-1" : "grid-cols-2";

  return (
    <div className={cn("grid gap-3", gridClass)}>
      {options.map((opt) => {
        const selected = isSelected(opt);

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => handleClick(opt)}
            className={cn(
              "w-full text-left p-4 rounded-xl border-2 transition-all duration-150",
              "hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20",
              selected ? "border-primary bg-primary/5" : "border-border bg-card",
              error && "border-destructive/40"
            )}
          >
            <div className="flex items-start gap-3">
              {/* Indicator: circle for select, square for multiselect */}
              <div
                className={cn(
                  "w-5 h-5 border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all",
                  isMulti ? "rounded-md" : "rounded-full",
                  selected ? "border-primary bg-primary" : "border-muted-foreground/30"
                )}
              >
                {selected && <Check className="w-3 h-3 text-primary-foreground" />}
              </div>

              <div className="flex-1 min-w-0">
                <span className={cn("font-semibold text-foreground block", selected && "text-primary")}>
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="text-sm text-muted-foreground mt-0.5 block">
                    {opt.description}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default QuestionSelect;
