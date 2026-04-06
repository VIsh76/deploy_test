import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

export type Resolvable<T> = T | ((answers: QuestionnaireAnswers) => T);

export interface SubStep {
  id:    string;
  title: Resolvable<string>;
  body:  Resolvable<string>;
  link?: Resolvable<{ url: string; label: string } | null>;
}

export interface OutcomeOption {
  value:    "win" | "lose" | "reschedule";
  label:    string;
  substeps: SubStep[];
}

export interface RegularBigStep {
  id:           string;
  kind:         "steps";
  title:        string;
  description?: string;
  substeps:     SubStep[];
}

export interface OutcomeBigStep {
  id:       string;
  kind:     "outcome";
  title:    string;
  question: string;
  outcomes: OutcomeOption[];
}

export type BigStep = RegularBigStep | OutcomeBigStep;

export interface LegalProcessTemplate {
  templateId: string;
  bigSteps:   BigStep[];
}
