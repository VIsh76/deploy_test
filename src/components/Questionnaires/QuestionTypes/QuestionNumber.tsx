import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import type { QuestionField } from "../types";

/**
 * QUESTION TYPE: Number / Currency
 *
 * - "number"   → plain numeric input
 * - "currency" → prefixed with "$", formats to 2 decimal places on blur,
 *                strips non-numeric chars on input
 *
 * Validation: min / max from field definition.
 */

interface Props {
  field: QuestionField;
  value: number | string | undefined;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
}

const baseClasses =
  "text-base py-3 rounded-xl border-2 transition-all " +
  "focus:ring-2 focus:ring-primary/20 focus:border-primary";

const QuestionNumber = ({ field, value, onChange, error, autoFocus }: Props) => {
  const isCurrency = field.type === "currency";

  const handleChange = (raw: string) => {
    if (isCurrency) {
      // Strip everything except digits and one decimal point
      const cleaned = raw.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
      onChange(cleaned);
    } else {
      // Integers only for plain number
      onChange(raw.replace(/\D/g, ""));
    }
  };

  const handleBlur = () => {
    if (!isCurrency || !value) return;
    const num = parseFloat(String(value));
    if (!isNaN(num)) onChange(num.toFixed(2));
  };

  const displayValue = value !== undefined && value !== null ? String(value) : "";

  if (isCurrency) {
    return (
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
          $
        </span>
        <Input
          type="text"
          inputMode="decimal"
          value={displayValue}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={field.placeholder ?? "0.00"}
          autoFocus={autoFocus}
          className={cn(baseClasses, "pl-8", error ? "border-destructive" : "border-border")}
        />
      </div>
    );
  }

  return (
    <Input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={field.placeholder ?? "Enter a number"}
      autoFocus={autoFocus}
      className={cn(baseClasses, "px-4", error ? "border-destructive" : "border-border")}
    />
  );
};

export default QuestionNumber;
