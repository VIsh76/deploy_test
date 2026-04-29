import type { LegalProcessTemplate, SubStep } from "../types";
import { AskDate, AfterAllTicks } from "../substepHelpers";
import { loadTimeline, saveTimeline } from "@/components/legaltypes/timeline";
import { BANK_STORAGE_KEYS } from "@/components/pdf/doc-templates/retrieve-money-docs";
import { Bell, Banknote, Search, HelpCircle, Landmark, FileCheck } from "lucide-react";

// ── Shared: bank info collection + bank subpoena substeps ─────────────────────
// Reused in both "I know the bank" and "debtor responded with bank info" paths.
// AskDate for serving date is in afterAllTicks on the OutcomeOption, not here.

const bankSubpoenaSubsteps: SubStep[] = [
  {
    id:    "bank-info",
    title: "Enter the bank's information",
    body:  "Provide the bank name and branch address. These will be used to fill the Information Subpoena for the bank.",
    textInputs: [
      { storageKey: BANK_STORAGE_KEYS.name,    label: "Bank name",           placeholder: "e.g. Chase Bank"  },
      { storageKey: BANK_STORAGE_KEYS.address, label: "Bank branch address", placeholder: "e.g. 123 Main St" },
      { storageKey: BANK_STORAGE_KEYS.city,    label: "Borough / City",      placeholder: "e.g. Brooklyn"    },
      { storageKey: BANK_STORAGE_KEYS.zip,     label: "ZIP code",            placeholder: "e.g. 11201"       },
    ],
  },
  {
    id:          "bank-subpoena-generate",
    title:       "Generate the Information Subpoena for the bank",
    body:        "Print the document, then sign it. You will bring it to the court clerk to have it officially issued.",
    generateDoc: { configId: "subpoena-bank", buttonLabel: "Open Subpoena (Bank) in My Documents", templateId: "retrieve_the_money" },
  },
  {
    id:    "bank-subpoena-clerk",
    title: "Bring the subpoena to the Small Claims Court clerk",
    body:  "Take the printed Information Subpoena to the Small Claims Court clerk's window. The clerk will issue it officially. Fee: $2–3. The clerk or a process server then serves it on the bank.",
  },
];

const bankSubpoenaAfterAllTicks = AskDate(
  "serving-subpoena-bank-date",
  "When was the subpoena served on the bank?",
  "serving_subpoena_bank",
  "Record the service date — the bank has 7 days to respond with account information.",
);

// ── Satisfaction date substep (clears all deadlines on save) ─────────────────

const satisfactionDateSubstep: SubStep = {
  id:    "satisfaction-filed-date",
  title: "When did you go to the court to file?",
  body:  "Record the filing date in your timeline. Once saved, all pending deadlines will be cleared — your case is fully resolved.",
  dateInput: {
    label:         "When did you go to the court to file?",
    timelineEvent: "file_satisfaction",
    onSave: () => {
      const tl = loadTimeline();
      if (tl) saveTimeline({ ...tl, deadlines: [] });
    },
  },
};

// ── Template ──────────────────────────────────────────────────────────────────

export const retrieveTheMoneyProcess: LegalProcessTemplate = {
  templateId: "retrieve_the_money",
  bigSteps: [

    // ── Step 1: Receive Notice & Demand Payment ───────────────────────────────
    {
      id:          "demand-payment",
      kind:        "steps",
      icon:        Bell,
      title:       "Receive Notice & Demand Payment",
      description: "The court mails a Notice of Judgment to both parties. You must demand payment — the court will not collect on your behalf.",
      substeps: [
        {
          id:    "receive-notice",
          title: "Receive your Notice of Judgment",
          body:  "The court mails the Notice of Judgment to both parties. It contains the amount awarded and instructions for collection. Keep it — you will need it for all enforcement steps.\n\nNote: interest accrues at 9% per year on the unpaid amount from the judgment date.",
        },
        {
          id:    "contact-debtor",
          title: "Contact the debtor and request full payment",
          body:  "Reach out directly (by phone or in writing) to request payment of the full judgment amount including any accrued interest. Many debtors pay at this stage to avoid formal enforcement.",
        },
        {
          id:      "wait-30-days",
          title:   "Wait 30 days from the Notice of Judgment",
          body:    "The debtor has 30 days from receiving the Notice of Judgment to pay voluntarily. If they pay in full within that window, proceed to Step 2. If not, you may begin formal enforcement after 30 days.",
          warning: "Do not begin enforcement before the 30-day window has closed.",
        },
      ],
      afterAllTicks: AfterAllTicks(
        AskDate("notice-of-judgment-date", "When did you receive the Notice of Judgment?", "judgement_notice"),
      ),
    },

    // ── Step 2: Did the debtor pay? ───────────────────────────────────────────
    {
      id:       "debtor-paid",
      kind:     "outcome",
      icon:     Banknote,
      title:    "Did the Debtor Pay?",
      question: "Has the debtor paid the full judgment amount (including accrued interest)?",
      outcomes: [

        // YES — skip all enforcement steps, go straight to Satisfaction
        {
          value:     "yes",
          label:     "Yes — I received full payment",
          terminal:  false,
          skipSteps: 3,   // skip Find Money (2), Did Debtor Respond (3), Get the Money (4)
          substeps: [
            {
              id:    "verify-full-payment",
              title: "Verify you received the full amount",
              body:  "Confirm the payment covers the original judgment plus 9% annual interest accrued since the judgment date.",
            },
          ],
          afterAllTicks: AskDate("debtor-pays-date", "When did you receive payment?", "debtor_pays",
            "Record the payment date in your timeline."),
        },

        // NO — advance to enforcement
        {
          value:    "no",
          label:    "No — 30 days have passed without payment",
          terminal: false,
          substeps: [
            {
              id:    "confirm-no-payment",
              title: "Confirm the 30-day window has passed",
              body:  "You may only begin enforcement after 30 days from the debtor receiving the Notice of Judgment. Once confirmed, proceed to the next step to locate the debtor's bank.",
            },
          ],
        },

      ],
    },

    // ── Step 3: Find the Money ────────────────────────────────────────────────
    {
      id:          "find-the-money",
      kind:        "outcome",
      icon:        Search,
      title:       "Find the Money",
      description: "An Information Subpoena (CPLR § 5224) is a court-issued document that legally compels a person or institution to disclose financial information under oath within 7 days. Non-compliance is contempt of court.",
      question:    "Do you know which bank the debtor uses?",
      outcomes: [

        // YES — collect bank info, serve bank subpoena directly
        //        skipSteps: 1 skips "Did debtor respond?" since it's not needed
        {
          value:         "yes",
          label:         "Yes — I know the debtor's bank",
          terminal:      false,
          skipSteps:     1,
          substeps:      bankSubpoenaSubsteps,
          afterAllTicks: bankSubpoenaAfterAllTicks,
        },

        // NO — serve debtor subpoena first, then ask if they responded
        {
          value:    "no",
          label:    "No — I do not know the debtor's bank",
          terminal: false,
          substeps: [
            {
              id:    "two-subpoenas-intro",
              title: "You will need two Information Subpoenas",
              body:  "First, serve one on the debtor to compel them to reveal their bank. Once you have the bank name, you will serve a second subpoena on the bank to seize the funds.",
            },
            {
              id:          "generate-debtor-subpoena",
              title:       "Generate the Information Subpoena for the debtor",
              body:        "Print the document, then sign it. You will bring it to the court clerk to have it officially issued.",
              generateDoc: { configId: "subpoena-debtor", buttonLabel: "Open Subpoena (Debtor) in My Documents", templateId: "retrieve_the_money" },
            },
            {
              id:    "serve-debtor-subpoena",
              title: "Bring the subpoena to the Small Claims Court clerk",
              body:  "Take the printed Information Subpoena to the clerk's window. The clerk will issue it officially for a fee of $2–3. The clerk or a process server then serves it on the debtor.",
            },
            {
              id:      "keep-receipt",
              title:   "Keep your proof of service",
              body:    "Retain the certified mail receipt or the server's affidavit. If the debtor does not respond within 7 days, this proof is required to bring a contempt motion.",
              warning: "If the deadline passes without a response, the debtor is in contempt of court. Proceed to the next step.",
            },
          ],
          afterAllTicks: AskDate(
            "serving-subpoena-debtor-date",
            "When was the subpoena served on the debtor?",
            "serving_subpoena",
            "Record the service date — the debtor has 7 days to respond with their bank account information.",
          ),
        },

      ],
    },

    // ── Step 4: Did the Debtor Respond? ──────────────────────────────────────
    // Only reached when the "No — I do not know the bank" path is taken.
    // Selecting "Yes" in Step 3 sets skipSteps: 1, so this step is hidden —
    // but it reappears immediately if the user switches back to "No".
    {
      id:          "debtor-responded",
      kind:        "outcome",
      icon:        HelpCircle,
      title:       "Did the Debtor Respond to the Subpoena?",
      description: "The debtor had 7 days to respond in writing with their bank account information.",
      question:    "Did the debtor respond to the Information Subpoena?",
      outcomes: [

        // YES — now we have the bank, collect info and serve bank subpoena
        {
          value:         "yes",
          label:         "Yes — the debtor disclosed their bank information",
          terminal:      false,
          substeps:      bankSubpoenaSubsteps,
          afterAllTicks: bankSubpoenaAfterAllTicks,
        },

        // NO — contempt of court
        {
          value:    "no",
          label:    "No — the debtor did not respond (7 days have passed)",
          terminal: false,
          substeps: [
            {
              id:    "contempt-intro",
              title: "The debtor is in contempt of court",
              body:  "Failure to respond to a court-issued Information Subpoena within 7 days is contempt under CPLR § 5251. Return to the Small Claims Court with your proof of service.",
            },
            {
              id:    "contempt-motion",
              title: "File a motion for contempt — Order to Show Cause",
              body:  "Ask the clerk for an \"Order to Show Cause\" form. The court will schedule a hearing at which the debtor must explain why they did not comply. If they cannot, the judge may impose fines or jail until they comply.",
              link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court" },
            },
            {
              id:    "contempt-resolution",
              title: "Once contempt is resolved, click Next Phase",
              body:  "After the court compels compliance and you have the bank information, click \"Next Phase\" to proceed with the bank subpoena and collection.",
            },
          ],
        },

      ],
    },

    // ── Step 5: Get the Money ─────────────────────────────────────────────────
    {
      id:          "get-the-money",
      kind:        "steps",
      icon:        Landmark,
      title:       "Get the Money",
      description: "A Sheriff or City Marshal is a court-authorized enforcement officer who can levy bank accounts on your behalf.",
      substeps: [
        {
          id:    "contact-marshal",
          title: "Contact a Sheriff or City Marshal",
          body:  "Contact an enforcement officer in the county where the debtor's bank branch is located. Ask the clerk at the court where you filed for a current list of City Marshals and the Sheriff's contact information (one deputy Sheriff per borough).\n\nRequest an \"Execution\" — a court order authorizing the officer to levy the bank account. Fee: $5 from the County Clerk.",
          link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court — find your court" },
        },
        {
          id:      "marshal-levy",
          title:   "The Marshal serves a Restraining Notice and levies the account",
          body:    "The officer serves a Restraining Notice on the bank, freezing the account, then levies (seizes) funds up to your full judgment amount plus 9% annual interest.",
          warning: "Exemptions apply: the first $3,425 is protected if the account receives directly deposited exempt benefits (Social Security, SSI, pensions, etc.). The first $4,080 is generally protected in all other accounts.",
        },
        {
          id:    "receive-funds",
          title: "Receive the funds from the Marshal",
          body:  "The Marshal collects the funds from the bank and forwards them to you, less the Marshal's fee (typically 5% of the amount collected). Once you have received the full judgment amount, proceed to the final step.",
        },
      ],
    },

    // ── Step 6: File Satisfaction of Judgment ─────────────────────────────────
    {
      id:                "satisfaction",
      kind:              "steps",
      icon:              FileCheck,
      title:             "File Satisfaction of Judgment",
      description:       "You are legally required to notify the court once you have been paid. Complete these steps to close your case.",
      completionMessage: "Congratulations — your case is fully resolved!",
      substeps: [
        {
          id:      "go-to-court",
          title:   "Go to the Small Claims Court and file a Satisfaction of Judgment",
          body:    "Obtain a Satisfaction of Judgment form from the court clerk, have it acknowledged before a Notary Public, then file it with the Small Claims Court. There is no filing fee.",
          warning: "You are legally required to file a Satisfaction of Judgment after being paid in full. Failure to do so can have legal consequences.",
          link:    { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court" },
        },
        {
          id:    "send-copy-to-debtor",
          title: "Send a copy of the Satisfaction to the debtor",
          body:  "Mail or deliver a copy of the filed Satisfaction of Judgment to the debtor. Keep proof of delivery (e.g., certified mail receipt).",
        },
      ],
      afterAllTicks: AfterAllTicks(satisfactionDateSubstep),
    },

  ],
};
