import type { PDFFormRegistry } from "../types";
import { hpActionForm }        from "./hp-action";
import { securityDepositForm } from "./security-deposit";
import { nycCivilCourtForm }   from "./nyc-civil-court";
import { depositClaimForm }    from "./deposit-claim";

/**
 * PDF FORM REGISTRY
 *
 * Maps questionnaire template id → PDF form config.
 * To add a new form: create a config file and register it here.
 */
export const PDF_FORMS: PDFFormRegistry = {
  [hpActionForm.templateId]:        hpActionForm,
  [securityDepositForm.templateId]: securityDepositForm,
  [nycCivilCourtForm.templateId]:   nycCivilCourtForm,
  [depositClaimForm.templateId]:    depositClaimForm,
};