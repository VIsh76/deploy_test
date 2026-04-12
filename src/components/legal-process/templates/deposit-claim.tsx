import type { LegalProcessTemplate } from "../types";
import { selectCourthouses }         from "@/components/legaltypes/courts";
import { getCourtFees }              from "@/components/legaltypes/court-fees";
import { loadTimeline, cancelDeadline, saveTimeline } from "@/components/legaltypes/timeline";
import { AskDate, AfterAllTicks, setTrialOutcome } from "../substepHelpers";
import {
  SUBSTEP_WIN_JUDGMENT,
  SUBSTEP_WIN_ENFORCE,
  SUBSTEP_LOSE_APPEAL,
  SUBSTEP_LOSE_ATTORNEY,
  SUBSTEP_RESCHEDULE_NOTE,
  SUBSTEP_RESCHEDULE_DOCS,
  SUBSTEP_RESCHEDULE_CONTACT,
} from "./shared/shared-substeps.ts";
import { FileText, HandPlatter, Ear, Gavel, ExternalLink, MapPin } from "lucide-react";

// ─── Borough → County mapping (NYC only) ─────────────────────────────────────

const BOROUGH_TO_COUNTY: Record<string, string> = {
  manhattan:       "New York",
  brooklyn:        "Kings",
  bronx:           "Bronx",
  queens:          "Queens",
  "staten island": "Richmond",
};

// ─── Template ─────────────────────────────────────────────────────────────────

export const depositClaimProcess: LegalProcessTemplate = {
  templateId: "deposit_claim",
  bigSteps: [
    {
      id:    "filing",
      kind:  "steps",
      icon:  FileText,
      title: "Filing",
      substeps: [
        {
          id:    "find-court",
          title: "Find your court",
          body: (answers) => {
            const rawBorough = String(answers["CLAIMENT_BOROUGH_CITY"] ?? "").trim();

            // Claimant is outside NYC
            if (rawBorough.toLowerCase() === "other") {
              return (
                "Since you live outside NYC, you must file in the Small Claims Court " +
                "of the county where the defendant lives or does business.\n\n" +
                "Use the link below to find the correct courthouse."
              );
            }

            const county = BOROUGH_TO_COUNTY[rawBorough.toLowerCase()];
            if (!county) {
              return "File in the Small Claims Court of the county where the defendant lives or does business.";
            }

            const courts = selectCourthouses({ counties: county, types: "small_claims" });

            if (courts.length === 0) {
              return `No small claims courthouse found for ${rawBorough}. Please use the link below to locate the correct court.`;
            }

            const intro = courts.length === 1
              ? `File at:`
              : `You may file at any of these courthouses in ${rawBorough}:`;

            return (
              <div className="space-y-3">
                <p>{intro}</p>
                {courts.map((c) => {
                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`;
                  return (
                    <div key={c.id} className="pl-2 border-l-2 border-primary/30 space-y-0.5">
                      <p className="font-semibold text-foreground">{c.name}</p>
                      <p>{c.address}</p>
                      <div className="flex flex-wrap gap-3 mt-1">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <MapPin className="w-3 h-3" />
                          Directions
                        </a>
                        {c.website && (
                          <a
                            href={c.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          },
          link: { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court info" },
        },

        {
          id:    "filing-fee",
          title: "Pay the filing fee",
          body: (answers) => {
            const deposited = Number(answers["deposit_amount"]  ?? 0);
            const returned  = Number(answers["amount_returned"] ?? 0);
            const net       = Math.max(0, deposited - returned);

            const fees = getCourtFees("NY", "small_claim", net);

            if (fees.length === 0) {
              return `Your claim amount is $${net.toFixed(2)}. Visit the clerk's window for the applicable filing fee.`;
            }

            const fee = fees[0];
            return (
              `Your claim amount is $${net.toFixed(2)}.\n` +
              `The filing fee is $${fee.filing_fee} — bring the exact amount to the clerk's window.`
            );
          },
          warning: "Payment must be in CASH — exact amount. Credit cards and personal cheques are NOT accepted.",
        },
      ],
      afterAllTicks: AfterAllTicks(AskDate("filing-date", "When did you file?", "filing")),
    },

    {
      id:    "serving",
      kind:  "steps",
      icon:  HandPlatter,
      title: "Serving the Defendant",
      onComplete: () => {
        const tl = loadTimeline();
        if (tl) saveTimeline(cancelDeadline(tl, "serving_notice"));
      },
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
      afterAllTicks: AfterAllTicks(AskDate("hearing-date", "What is your hearing date?", "hearing")),
    },

    {
      id:    "hearing",
      kind:  "steps",
      icon:  Ear,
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
      icon:     Gavel,
      title:    "Outcome",
      question: "What was the result of your hearing?",
      onSelect: (value) => {
        if (value === "win")  setTrialOutcome("deposit_claim", true);
        if (value === "lose") setTrialOutcome("deposit_claim", false);
        // "reschedule" — trial not yet over, do not set flags
      },
      outcomes: [
        {
          value: "win",
          label: "I won",
          substeps: [
            SUBSTEP_WIN_JUDGMENT,
            SUBSTEP_WIN_ENFORCE,
          ],
          cta: {
            label: "Retrieve My Money →",
            to:    "/intake/:claimType/getmymoney",
          },
        },
        {
          value: "lose",
          label: "I lost",
          substeps: [
            SUBSTEP_LOSE_APPEAL,
            SUBSTEP_LOSE_ATTORNEY,
          ],
        },
        {
          value: "reschedule",
          label: "It was rescheduled",
          substeps: [
            SUBSTEP_RESCHEDULE_NOTE,
            SUBSTEP_RESCHEDULE_DOCS,
            SUBSTEP_RESCHEDULE_CONTACT,
          ],
        },
      ],
    },
  ],
};
