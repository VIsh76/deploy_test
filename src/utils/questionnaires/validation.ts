import { ValidationRule } from "../../types/questionnaire";

export function validateValue(
  value: any,
  rules?: ValidationRule[]
): string | null {
  if (!rules) return null;

  for (const rule of rules) {
    switch (rule.type) {
      case "required":
        if (value === undefined || value === "") {
          return rule.message;
        }
        break;
      case "min":
        if (value < rule.value) return rule.message;
        break;
      case "max":
        if (value > rule.value) return rule.message;
        break;
      case "regex":
        if (!rule.value.test(value)) return rule.message;
        break;
    }
  }

  return null;
}
