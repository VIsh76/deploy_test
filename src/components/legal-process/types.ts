import type { ReactNode } from "react";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import type { LucideIcon } from "lucide-react";

export type Resolvable<T> = T | ((answers: QuestionnaireAnswers) => T);

export interface DateInputConfig {
  /** Label shown above the date picker. */
  label:         string;
  /** LegalEventId string to record in the timeline when the user saves. */
  timelineEvent: string;
  /** Optional callback fired after the date is successfully saved to the timeline. */
  onSave?:       () => void;
}

export interface TextInputConfig {
  storageKey:   string;
  label:        string;
  placeholder?: string;
}

export interface SubStep {
  id:          string;
  title:       Resolvable<string>;
  body:        Resolvable<ReactNode>;
  /** Displayed in red beneath the body — use for critical warnings. */
  warning?:    Resolvable<string>;
  link?:       Resolvable<{ url: string; label: string } | null>;
  /** When present, renders an inline date picker that saves to the Timeline. */
  dateInput?:  DateInputConfig;
  /** When present, renders labeled text fields that save to localStorage. */
  textInputs?: TextInputConfig[];
  /**
   * When present, renders a button that navigates to My Documents with this
   * document pre-selected. Use `templateId` to override the templateId in nav
   * state (needed when the document is registered under a different templateId
   * than the current claim, e.g. "retrieve_the_money" inside a deposit claim flow).
   */
  generateDoc?: { configId: string; buttonLabel?: string; templateId?: string };
  /** When present, renders a navigation button. Use `:claimType` as a placeholder. */
  cta?:        { label: string; to: string };
}

export interface OutcomeOption {
  value:     string;
  label:     string;
  substeps:  SubStep[];
  /**
   * When true (default), this outcome ends the phase — no "Next Phase" button is shown.
   * Set to false to allow advancing to the next BigStep after selecting this outcome.
   */
  terminal?: boolean;
  /**
   * Number of BigSteps to skip when "Next Phase" is clicked.
   * Defaults to 0 (advance to the immediately following step).
   * e.g. skipSteps: 1 skips the next step and lands on the one after.
   */
  skipSteps?: number;
  /**
   * Shown after all substeps are checked — mirrors the same field on RegularBigStep.
   * Gates the "Next Phase" button until the user saves the date.
   */
  afterAllTicks?: SubStep;
  /**
   * When set, renders a prominent CTA button below the substeps.
   * Use `:claimType` as a placeholder — it will be substituted at render time.
   * e.g. to: "/intake/:claimType/getmymoney"
   */
  cta?: { label: string; to: string };
}

export interface RegularBigStep {
  id:                  string;
  kind:                "steps";
  title:               string;
  description?:        string;
  icon?:               LucideIcon;
  substeps:            SubStep[];
  /** Shown only after every substep is checked. */
  afterAllTicks?:      SubStep;
  /** Called when the user clicks "Next Phase" (all substeps done). */
  onComplete?:         () => void;
  /** Shown in place of "All done!" when this is the last step and all substeps are complete. */
  completionMessage?:  string;
}

export interface OutcomeBigStep {
  id:           string;
  kind:         "outcome";
  title:        string;
  description?: string;
  question:     string;
  outcomes:     OutcomeOption[];
  icon?:        LucideIcon;
  /** Called whenever the user selects an outcome (fired on every selection, not just first). */
  onSelect?:    (value: string) => void;
}

export type BigStep = RegularBigStep | OutcomeBigStep;

export interface LegalProcessTemplate {
  templateId: string;
  bigSteps:   BigStep[];
}
