// utils/conditions.ts
import { Condition } from "../../types/questionnaire";

export function evaluateCondition(
  condition: Condition,
  answers: Record<string, any>
): boolean {
  const actual = answers[condition.field];

  switch (condition.operator) {
    case "equals":
      return actual === condition.value;
    case "not_equals":
      return actual !== condition.value;
    case "gt":
      return actual > condition.value;
    case "lt":
      return actual < condition.value;
    case "gte":
      return actual >= condition.value;
    case "lte":
      return actual <= condition.value;
    default:
      return true;
  }
}
