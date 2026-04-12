/**
 * DOC_REGISTRY
 *
 * Maps questionnaire templateId → list of DocGenConfig objects.
 * Each config produces one document entry in the My Documents page.
 *
 * To add a document for a claim type:
 *   1. Create a .txt template in src/data/doc_templates/
 *   2. Create a DocGenConfig in a new file here (e.g. hp-action-docs.ts)
 *   3. Add it to the correct templateId array below
 */

import type { DocGenConfig } from "../docgen";
import { demandLetterConfig }                       from "./deposit-claim-docs";
import { subpoenaDebtorConfig, subpoenaBankConfig } from "./retrieve-money-docs";

export const DOC_REGISTRY: Record<string, DocGenConfig[]> = {
  deposit_claim:       [demandLetterConfig],
  retrieve_the_money:  [subpoenaDebtorConfig, subpoenaBankConfig],
};

/** Flat lookup by config id — used by SubStepItem to find a config from generateDoc.configId. */
export const DOC_BY_ID: Record<string, DocGenConfig> = Object.fromEntries(
  Object.values(DOC_REGISTRY).flat().map(c => [c.id, c]),
);
