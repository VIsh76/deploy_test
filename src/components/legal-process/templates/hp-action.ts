import type { LegalProcessTemplate } from "../types";

export const hpActionProcess: LegalProcessTemplate = {
  templateId: "hp_action",
  bigSteps: [
    {
      id:    "filing",
      kind:  "steps",
      title: "Filing",
      substeps: [
        {
          id:    "file-housing-court",
          title: "File your HP Action at Housing Court",
          body:  "Bring your completed petition to the Housing Court in the borough where your apartment is located. Filing is free.",
          link:  { url: "https://www.nycourts.gov/courts/nyc/housing/", label: "NYC Housing Courts" },
        },
        {
          id:    "get-index-number",
          title: "Receive your index number",
          body:  "The clerk will assign your case an index number. Write it down — you'll need it for all future court interactions.",
        },
      ],
    },

    {
      id:    "inspection",
      kind:  "steps",
      title: "Inspection",
      substeps: [
        {
          id:    "hpd-visit",
          title: "HPD inspector visits your apartment",
          body:  "The court will schedule an HPD inspection. Make sure you or a trusted person is home for the inspector.",
        },
        {
          id:    "violations-issued",
          title: "HPD issues violations to your landlord",
          body:  "After the inspection, HPD will issue official violations for any conditions found. These become part of your court record.",
        },
      ],
    },

    {
      id:    "court-date",
      kind:  "steps",
      title: "Court Date",
      substeps: [
        {
          id:    "attend-hearing",
          title: "Attend your court date",
          body:  "Bring copies of all evidence: photos, HPD violation records, any written communications with your landlord.",
        },
        {
          id:    "present-case",
          title: "Present your case to the judge",
          body:  "Explain the conditions clearly. The judge may order repairs and set a deadline for your landlord to comply.",
        },
      ],
    },

    {
      id:       "outcome",
      kind:     "outcome",
      title:    "Outcome",
      question: "What was the result of your court date?",
      outcomes: [
        {
          value: "win",
          label: "I won — repairs ordered",
          substeps: [
            {
              id:    "win-order",
              title: "Judge issues an order to repair",
              body:  "Your landlord is legally required to fix the conditions by the date set in the order. Keep a copy of the order.",
            },
            {
              id:    "win-followup",
              title: "Follow up if repairs are not made",
              body:  "If repairs aren't done by the deadline, return to court to report non-compliance. The judge can hold your landlord in contempt.",
            },
          ],
        },
        {
          value: "lose",
          label: "My case was dismissed",
          substeps: [
            {
              id:    "lose-appeal",
              title: "Consider appealing the decision",
              body:  "You have 30 days to file a Notice of Appeal. Consult a housing attorney to assess your chances.",
              link:  { url: "https://www.nycourts.gov/courts/appellateterm/", label: "Appellate Term info" },
            },
            {
              id:    "lose-311",
              title: "Continue reporting conditions to 311",
              body:  "Even if the case was dismissed, you can still file 311 complaints and request HPD inspections independently.",
            },
          ],
        },
        {
          value: "reschedule",
          label: "It was adjourned",
          substeps: [
            {
              id:    "reschedule-date",
              title: "Note your new court date",
              body:  "Write down the adjourned date before leaving the courthouse and add it to your calendar.",
            },
            {
              id:    "reschedule-prep",
              title: "Continue documenting conditions",
              body:  "Keep taking photos and logging any new developments before your next court appearance.",
            },
          ],
        },
      ],
    },
  ],
};
