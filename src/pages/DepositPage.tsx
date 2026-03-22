import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import templateJson from "@/components/Questionnaires/templates/deposit-claim.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * DEPOSIT CLAIM PAGE
 *
 * Route: /intake/deposit
 *
 * Guides the user through the deposit-claim questionnaire, then sends
 * answers to the PDF generator at /pdf/deposit_claim.
 *
 * Post-processing (CheckBox_deposit, Amount_Claimed, etc.) happens
 * in src/components/pdf/forms/deposit-claim.ts via overrides.
 */
export default function DepositPage() {
  const navigate = useNavigate();
  const template = useResolvedTemplate(rawTemplate);

  const handleComplete = (answers: QuestionnaireAnswers) => {
    navigate("/pdf/deposit_claim", {
      state: { answers, templateId: "deposit_claim" },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link
            to="/start"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
            Security Deposit
          </span>
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-2xl py-8">
        {!template ? (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">Loading…</span>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-1">
                Small Claims Court
              </p>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Security deposit claim
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Answer a few questions about your deposit dispute. We'll prepare
                a court-ready Statement of Claim (CIV-SC-50) for you to file.
                Takes about 2 minutes.
              </p>
            </div>

            <Questionnaire
              template={template}
              storageKey="recourse_deposit_draft"
              onComplete={handleComplete}
            />
          </>
        )}
      </main>
    </div>
  );
}