import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuestionField, QuestionnaireAnswers, QuestionnaireValue, UploadedFile } from "./types";

import QuestionText       from "./QuestionTypes/QuestionText";
import QuestionDate       from "./QuestionTypes/QuestionDate";
import QuestionBoolean    from "./QuestionTypes/QuestionBoolean";
import QuestionNumber     from "./QuestionTypes/QuestionNumber";
import QuestionSelect     from "./QuestionTypes/QuestionSelect";
import QuestionAddress    from "./QuestionTypes/QuestionAddress";
import QuestionFileUpload from "./QuestionTypes/QuestionFileUpload";

/**
 * QUESTION STEP
 *
 * Renders a single question field inside the IntakeCard / IntakeQuestion
 * visual shell. Delegates the actual input to the appropriate QuestionType
 * component based on field.type.
 *
 * Supported field types
 * ─────────────────────
 *   text | textarea | email | tel  →  QuestionText
 *   date | date_approximate        →  QuestionDate
 *   boolean                        →  QuestionBoolean
 *   number | currency              →  QuestionNumber
 *   select | multiselect           →  QuestionSelect
 *   address                        →  QuestionAddress
 *   file_upload                    →  QuestionFileUpload
 *
 * The parent (Questionnaire / useQuestionnaire) is responsible for:
 *   - visibility gating (showWhen)
 *   - providing + updating answers
 *   - surfacing validation errors
 */

interface Props {
  field: QuestionField;
  answers: QuestionnaireAnswers;
  onChange: (fieldId: string, value: QuestionnaireValue) => void;
  error?: string;
  autoFocus?: boolean;
}

const QuestionStep = ({ field, answers, onChange, error, autoFocus }: Props) => {
  const value = answers[field.id];

  const renderInput = () => {
    switch (field.type) {
      case "text":
      case "textarea":
      case "email":
      case "tel":
        return (
          <QuestionText
            field={field}
            value={(value as string) ?? ""}
            onChange={(v) => onChange(field.id, v)}
            error={error}
            autoFocus={autoFocus}
          />
        );

      case "date":
      case "date_approximate":
        return (
          <QuestionDate
            field={field}
            value={value as Date | undefined}
            onChange={(v) => onChange(field.id, v)}
            error={error}
          />
        );

      case "boolean":
        return (
          <QuestionBoolean
            field={field}
            value={value as boolean | undefined}
            onChange={(v) => onChange(field.id, v)}
            error={error}
          />
        );

      case "number":
      case "currency":
        return (
          <QuestionNumber
            field={field}
            value={value as string | number | undefined}
            onChange={(v) => onChange(field.id, v)}
            error={error}
            autoFocus={autoFocus}
          />
        );

      case "select":
      case "multiselect":
        return (
          <QuestionSelect
            field={field}
            value={value as string | string[] | undefined}
            onChange={(v) => onChange(field.id, v)}
            error={error}
          />
        );

      case "address":
        return (
          <QuestionAddress
            field={field}
            value={value as any}
            onChange={(v) => onChange(field.id, v)}
            error={error}
          />
        );

      case "file_upload":
        return (
          <QuestionFileUpload
            field={field}
            value={value as UploadedFile | null | undefined}
            onChange={(v) => onChange(field.id, v)}
            error={error}
          />
        );

      default:
        return (
          <p className="text-sm text-destructive">
            Unknown question type: {(field as any).type}
          </p>
        );
    }
  };

  return (
    <div className="premium-card animate-fade-in space-y-4">
      {/* Question label */}
      <div className="space-y-2">
        <h2 className="text-xl font-bold text-foreground leading-snug">
          {field.questionText}
          {field.required && (
            <span className="text-destructive ml-1 text-base font-normal" aria-hidden>
              *
            </span>
          )}
        </h2>

        {field.helperText && (
          <p className="text-sm text-muted-foreground leading-relaxed flex items-start gap-2">
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-primary/60" />
            <span>{field.helperText}</span>
          </p>
        )}
      </div>

      {/* Input */}
      <div className="pt-2">{renderInput()}</div>

      {/* Inline error (shown for non-file-upload types; file_upload renders its own) */}
      {error && field.type !== "file_upload" && (
        <p className={cn("text-sm text-destructive flex items-center gap-2 animate-fade-in")}>
          <span className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

export default QuestionStep;
