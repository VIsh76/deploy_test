import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import templateJson from "@/components/Questionnaires/templates/security-deposit.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * INTAKE PAGE — Security deposit claim
 *
 * useResolvedTemplate() resolves all $ref steps (shared/claimant,
 * shared/landlord, shared/evidence) before passing to <Questionnaire>.
 */
export default function Intake() {
  const navigate = useNavigate();
  const template = useResolvedTemplate(rawTemplate);

  const handleComplete = (answers: QuestionnaireAnswers) => {
    navigate("/pdf/security_deposit", {
      state: { answers, templateId: "security_deposit" },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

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

      <main className="container max-w-2xl py-8">
        {!template ? (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">Loading…</span>
          </div>
        ) : (
          <Questionnaire
            template={template}
            storageKey="recourse_intake_draft"
            onComplete={handleComplete}
          />
        )}
      </main>

    </div>
  );
}