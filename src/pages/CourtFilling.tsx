import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import templateJson from "@/components/Questionnaires/templates/hp-action.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * COURT FILLING PAGE — HP Action
 *
 * Route: /intake/hp-action
 *
 * Flow:
 *   Guided HP Action questionnaire
 *     → onComplete(answers)
 *       → navigate("/intake/hp-action/next-steps", { state: { answers } })
 *
 * The next-steps page shows filing instructions + a CTA to generate the PDF.
 * No PDF is generated here directly.
 */
export default function CourtFilling() {
  const navigate = useNavigate();
  const template = useResolvedTemplate(rawTemplate);

  const handleComplete = (answers: QuestionnaireAnswers) => {
    navigate("/intake/hp-action/next-steps", {
      state: { answers },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link
            to="/evaluate"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
            HP Action
          </span>
        </div>
      </header>

      <main className="container max-w-2xl py-8">

        {!template ? (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading form…</span>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-1">
                Court Filing
              </p>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                HP Action intake
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Fill out the information below to prepare your Tenant's Request for Inspection (CIV-LT-61).
                Takes about 10 minutes. Your progress is saved automatically.
              </p>
            </div>

            <Questionnaire
              template={template}
              storageKey="recourse_intake_hp_action"
              onComplete={handleComplete}
            />
          </>
        )}

      </main>
    </div>
  );
}
