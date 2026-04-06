import type { LegalProcessTemplate } from "../types";

const BOROUGH_COURTS: Record<string, { name: string; address: string }> = {
  manhattan:     { name: "Manhattan Small Claims Court",     address: "111 Centre Street, New York, NY 10013" },
  brooklyn:      { name: "Brooklyn Small Claims Court",      address: "141 Livingston Street, Brooklyn, NY 11201" },
  bronx:         { name: "Bronx Small Claims Court",         address: "851 Grand Concourse, Bronx, NY 10451" },
  queens:        { name: "Queens Small Claims Court",        address: "89-17 Sutphin Boulevard, Jamaica, NY 11435" },
  "staten island": { name: "Staten Island Small Claims Court", address: "927 Castleton Avenue, Staten Island, NY 10310" },
};

export const depositClaimProcess: LegalProcessTemplate = {
  templateId: "deposit_claim",
  bigSteps: [
    {
      id:    "filing",
      kind:  "steps",
      title: "Filing",
      substeps: [
        {
          id:    "find-court",
          title: "Find your court",
          body: (answers) => {
            const borough = String(answers["defendants_borough_city"] ?? "").toLowerCase().trim();
            const court = BOROUGH_COURTS[borough];
            if (court) {
              return `File at the ${court.name} — ${court.address}.`;
            }
            return "File in the Small Claims Court of the county where the defendant lives or does business.";
          },
          link: { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court info" },
        },
        {
          id:    "filing-fee",
          title: "Pay the filing fee",
          body: (answers) => {
            const deposited = Number(answers["deposit_amount"] ?? 0);
            const returned  = Number(answers["amount_returned"] ?? 0);
            const net = deposited - returned;
            const range = net <= 1000 ? "$15–$20" : "$20–$30";
            return `The filing fee for your claim is approximately ${range}, payable at the clerk's window.`;
          },
        }
      ],
    },

    {
      id:    "serving",
      kind:  "steps",
      title: "Serving the Defendant",
      substeps: [
        {
          id:    "court-mail",
          title: "The court will mail a notice to the defendant",
          body:  "After you file, the court sends a notice to the defendant at the address you provided. You don't need to serve them yourself.",
        },
        {
          id:    "hearing-letter",
          title: "Wait for your hearing date letter",
          body:  "Your hearing date notice arrives by mail within approximately 2–4 weeks. Keep an eye on your mailbox.",
        },
      ],
    },

    {
      id:    "hearing",
      kind:  "steps",
      title: "Hearing",
      substeps: [
        {
          id:    "practice-story",
          title: "Remember your story",
          body:  "Practice explaining what happened in 2–3 clear sentences. Focus on the deposit amount, when it was paid, and why it wasn't returned.",
        },
        {
          id:    "print-evidence",
          title: "Print 3 copies of your evidence folder",
          body:  "One copy for you, one for the judge, and one for the defendant. Include your lease, receipts, demand letter, and any photos.",
        },
        {
          id:    "arrive-early",
          title: "Arrive 15 minutes early and check in with the clerk",
          body:  "Bring your ID and all documents. Let the clerk know you are there for your small claims hearing.",
        },
      ],
    },

    {
      id:       "outcome",
      kind:     "outcome",
      title:    "Outcome",
      question: "What was the result of your hearing?",
      outcomes: [
        {
          value: "win",
          label: "I won",
          substeps: [
            {
              id:    "win-judgment",
              title: "Court issues a judgment in your favor",
              body:  "The judge will sign a judgment order. Keep this document — it is your legal right to collect.",
            },
            {
              id:    "win-collect",
              title: "If the defendant doesn't pay within 30 days, you can enforce",
              body:  "You may enforce via wage garnishment or bank levy. File an Enforcement of Judgment form at the clerk's office.",
              link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/enforce.shtml", label: "NYCourts enforcement info" },
            },
          ],
        },
        {
          value: "lose",
          label: "I lost",
          substeps: [
            {
              id:    "lose-appeal",
              title: "You have 30 days to appeal to the Appellate Term",
              body:  "File a Notice of Appeal at the clerk's office. There is a filing fee. The appellate court reviews whether legal errors were made.",
              link:  { url: "https://www.nycourts.gov/courts/appellateterm/", label: "Appellate Term info" },
            },
            {
              id:    "lose-attorney",
              title: "Consider consulting a tenant attorney",
              body:  "A housing attorney can review the record and advise whether an appeal is worth pursuing. Many offer free consultations.",
            },
          ],
        },
        {
          value: "reschedule",
          label: "It was rescheduled",
          substeps: [
            {
              id:    "reschedule-note",
              title: "Note your new hearing date",
              body:  "Write down the new date and time before you leave the courthouse. Add it to your calendar immediately.",
            },
            {
              id:    "reschedule-docs",
              title: "Bring the same documents to your new hearing",
              body:  "Nothing changes — prepare the same evidence packet and arrive 15 minutes early.",
            },
            {
              id:    "reschedule-contact",
              title: "Contact the court if you can't attend",
              body:  "Call the clerk's office as soon as possible to request another adjournment. Missing without notice may result in dismissal.",
            },
          ],
        },
      ],
    },
  ],
};
