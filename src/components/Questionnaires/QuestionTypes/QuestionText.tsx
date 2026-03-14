import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { QuestionField } from "../types";

/**
 * QUESTION TYPE: Text / Textarea / Email / Tel
 *
 * Reuses the existing IntakeTextField visual pattern (large, rounded,
 * focus ring) but is driven by the template engine rather than hardcoded props.
 */

interface Props {
  field: QuestionField;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
}

const baseClasses =
  "text-base py-3 px-4 rounded-xl border-2 transition-all " +
  "focus:ring-2 focus:ring-primary/20 focus:border-primary";

const QuestionText = ({ field, value, onChange, error, autoFocus }: Props) => {
  const classes = cn(baseClasses, error ? "border-destructive" : "border-border");

  if (field.type === "textarea") {
    return (
      <div className="relative">
        <Textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          maxLength={field.validation?.find((v) => v.type === "maxLength")?.value as number}
          autoFocus={autoFocus}
          rows={4}
          className={classes}
        />
      </div>
    );
  }

  const inputType =
    field.type === "email" ? "email" :
    field.type === "tel"   ? "tel"   :
    "text";

  return (
    <Input
      type={inputType}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      autoFocus={autoFocus}
      className={classes}
    />
  );
};

export default QuestionText;
