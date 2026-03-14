/**
 * QUESTIONNAIRE MODULE — PUBLIC API
 *
 * Import from here rather than from individual files:
 *
 *   import Questionnaire, { useQuestionnaire } from "@/components/questionnaire";
 *   import type { QuestionnaireTemplate, QuestionnaireAnswers } from "@/components/questionnaire";
 *
 *   import securityDepositTemplate from "@/components/questionnaire/templates/security-deposit.json";
 *   import hpActionTemplate        from "@/components/questionnaire/templates/hp-action.json";
 */

export { default }              from "./Questionnaire";
export { useQuestionnaire }     from "./useQuestionnaire";
export { default as QuestionnaireProgress }    from "./QuestionnaireProgress";
export { default as QuestionStep }             from "./QuestionStep";

// Question type sub-components (export for custom layouts)
export { default as QuestionText }    from "./QuestionTypes/QuestionText";
export { default as QuestionDate }    from "./QuestionTypes/QuestionDate";
export { default as QuestionBoolean } from "./QuestionTypes/QuestionBoolean";
export { default as QuestionNumber }  from "./QuestionTypes/QuestionNumber";
export { default as QuestionSelect }  from "./QuestionTypes/QuestionSelect";
export { default as QuestionAddress } from "./QuestionTypes/QuestionAddress";

// Types
export type {
  QuestionnaireTemplate,
  QuestionnaireStep,
  QuestionField,
  QuestionOption,
  QuestionType,
  QuestionnaireAnswers,
  QuestionnaireValue,
  QuestionnaireProps,
  ApproximateDate,
  AddressValue,
  ValidationRule,
  ValidationResult,
  ShowCondition,
} from "./types";
  