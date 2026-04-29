import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import type { QuestionField, ApproximateDate } from "../types";

/**
 * QUESTION TYPE: Date / Date Approximate
 *
 * - "date"             → standard calendar picker, disallows future if nofuture=true
 * - "date_approximate" → adds "I don't know the exact date" toggle.
 *                        When checked, shows a free-text description field instead.
 *
 * Value shape:
 *   - date:             Date object
 *   - date_approximate: ApproximateDate { date?, isApproximate, approximateText? }
 */

interface Props {
  field: QuestionField;
  value: Date | ApproximateDate | undefined;
  onChange: (value: Date | ApproximateDate) => void;
  error?: string;
}

const QuestionDate = ({ field, value, onChange, error }: Props) => {
  const isApproximateType = field.type === "date_approximate";

  // Normalise value into working state.
  // When hydrated from localStorage, dates arrive as ISO strings — parse them back.
  const dateValue: Date | undefined = (() => {
    if (value instanceof Date) return value;
    if (typeof value === "string" && value) return new Date(value);
    return (value as ApproximateDate)?.date;
  })();

  const isApproximate = isApproximateType
    ? (value as ApproximateDate)?.isApproximate ?? false
    : false;

  const approximateText = isApproximateType
    ? (value as ApproximateDate)?.approximateText ?? ""
    : "";

  const [open, setOpen] = useState(false);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    if (isApproximateType) {
      onChange({ date, isApproximate: false, approximateText: "" });
    } else {
      onChange(date);
    }
    setOpen(false);
  };

  const handleApproximateToggle = (checked: boolean) => {
    onChange({
      date: checked ? undefined : dateValue,
      isApproximate: checked,
      approximateText: checked ? approximateText : "",
    });
  };

  const handleApproximateText = (text: string) => {
    onChange({ date: undefined, isApproximate: true, approximateText: text });
  };

  const today = new Date();

  const resolveDate = (raw: string): Date => {
    if (raw === "today") return today;
    return new Date(raw);
  };

  const fromDate = field.minDate ? resolveDate(field.minDate) : undefined;
  const toDate   = field.maxDate ? resolveDate(field.maxDate)
                 : field.nofuture ? today
                 : undefined;

  const disabledMatchers: Parameters<typeof Calendar>[0]["disabled"] = [];
  if (fromDate) disabledMatchers.push({ before: fromDate });
  if (toDate)   disabledMatchers.push({ after: toDate });
  const disabledDays = disabledMatchers.length ? disabledMatchers : undefined;

  const displayValue = () => {
    if (isApproximate && approximateText) return approximateText;
    if (dateValue) return format(dateValue, "MMMM d, yyyy");
    return null;
  };

  return (
    <div className="space-y-3">
      {/* Calendar picker — hidden when approximate toggle is on */}
      {!isApproximate && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal py-3 px-4 rounded-xl border-2 h-auto",
                error ? "border-destructive" : "border-border",
                !displayValue() && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
              {displayValue() ?? (field.placeholder ?? "Select a date")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateValue}
              onSelect={handleDateSelect}
              disabled={disabledDays}
              fromDate={fromDate}
              toDate={toDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      )}

      {/* Approximate text input — visible when toggled */}
      {isApproximate && (
        <Input
          value={approximateText}
          onChange={(e) => handleApproximateText(e.target.value)}
          placeholder='e.g., "sometime in late August 2023"'
          className={cn(
            "text-base py-3 px-4 rounded-xl border-2",
            error ? "border-destructive" : "border-border"
          )}
        />
      )}

      {/* Approximate toggle — only for date_approximate fields */}
      {isApproximateType && (
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id={`${field.id}-approx`}
            checked={isApproximate}
            onCheckedChange={(v) => handleApproximateToggle(!!v)}
          />
          <Label
            htmlFor={`${field.id}-approx`}
            className="text-sm text-muted-foreground cursor-pointer"
          >
            I don't know the exact date
          </Label>
        </div>
      )}
    </div>
  );
};

export default QuestionDate;
