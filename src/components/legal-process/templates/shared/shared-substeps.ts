/**
 * Reusable SubStep definitions that can be imported by multiple templates.
 * Import individual steps by name and compose them into BigStep substep arrays.
 */

import type { SubStep } from "../../types";

// ─── Enforcement / collection ─────────────────────────────────────────────────

export const SUBSTEP_WIN_JUDGMENT: SubStep = {
  id:    "shared-win-judgment",
  title: "Court issues a judgment in your favor",
  body:  "The judge will sign a judgment order. Keep this document — it is your legal right to collect.",
};

export const SUBSTEP_WIN_WAIT_PAYMENT: SubStep = {
  id:    "shared-win-wait-payment",
  title: "Wait 30 days for voluntary payment",
  body:  "The defendant has 30 days after the notice of judgment to pay you voluntarily. Many defendants pay at this stage to avoid enforcement.",
};

export const SUBSTEP_WIN_ENFORCE: SubStep = {
  id:    "shared-win-enforce",
  title: "If the defendant doesn't pay, you can enforce",
  body:  "You may enforce via wage garnishment or bank levy. File an Enforcement of Judgment form at the clerk's office.",
  link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/enforce.shtml", label: "NYCourts enforcement info" },
};

export const SUBSTEP_FILE_SATISFACTION: SubStep = {
  id:    "shared-file-satisfaction",
  title: "File a Satisfaction of Judgment once paid",
  body:  "Once you receive full payment, you must file a Satisfaction of Judgment with the court within approximately one month. Failure to do so can have legal consequences for you.",
};

// ─── Appeal ───────────────────────────────────────────────────────────────────

export const SUBSTEP_LOSE_APPEAL: SubStep = {
  id:    "shared-lose-appeal",
  title: "You have 30 days to appeal to the Appellate Term",
  body:  "File a Notice of Appeal at the clerk's office. There is a filing fee. The appellate court reviews whether legal errors were made.",
  link:  { url: "https://www.nycourts.gov/courts/appellateterm/", label: "Appellate Term info" },
};

export const SUBSTEP_LOSE_ATTORNEY: SubStep = {
  id:    "shared-lose-attorney",
  title: "Consider consulting a tenant attorney",
  body:  "A housing attorney can review the record and advise whether an appeal is worth pursuing. Many offer free consultations.",
};

// ─── Reschedule ───────────────────────────────────────────────────────────────

export const SUBSTEP_RESCHEDULE_NOTE: SubStep = {
  id:    "shared-reschedule-note",
  title: "Note your new hearing date",
  body:  "Write down the new date and time before you leave the courthouse. Add it to your calendar immediately.",
};

export const SUBSTEP_RESCHEDULE_DOCS: SubStep = {
  id:    "shared-reschedule-docs",
  title: "Bring the same documents to your new hearing",
  body:  "Nothing changes — prepare the same evidence packet and arrive 15 minutes early.",
};

export const SUBSTEP_RESCHEDULE_CONTACT: SubStep = {
  id:    "shared-reschedule-contact",
  title: "Contact the court if you can't attend",
  body:  "Call the clerk's office as soon as possible to request another adjournment. Missing without notice may result in dismissal.",
};
