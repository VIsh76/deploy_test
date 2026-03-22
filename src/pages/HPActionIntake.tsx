import { useLocation, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import type { HPActionEvaluation } from "@/hooks/useCaseEvaluation";
import templateJson from "@/components/Questionnaires/templates/hp-action.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * HP ACTION INTAKE PAGE
 *
 * Route: /intake/hp-action
 *
 * Thin wrapper — all step logic lives in:
 *   src/components/Questionnaires/templates/hp-action.json
 *
 * Accepts optional route state from /evaluate:
 *   { fromEvaluation: true, evaluation: HPActionEvaluation }
 * When present, shows a contextual banner at the top.
 *
 * On complete → /intake/hp-action/next-steps with answers in route state.
 *
 * NOTE: src/components/intake/hp-action/ has been deleted.
 *       All step UI is driven by the JSON template + generic QuestionStep.
 */

interface LocationState {
  fromEvaluation?: boolean;
  evaluation?: HPActionEvaluation;
}

const STRENGTH_BANNER: Record<string, { text: string; cls: string }> = {
  strong:   { text: "Your evaluation looks strong — let's get your documents ready.",         cls: "bg-success/8  border-success/25 text-success" },
  moderate: { text: "Based on your evaluation, you likely qualify for an HP Action.",          cls: "bg-primary/8  border-primary/20 text-primary" },
  weak:     { text: "You may qualify — complete the intake and we'll walk you through next steps.", cls: "bg-warning/8  border-warning/25 text-warning" },
};

export default function HPActionIntake() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const state      = location.state as LocationState | null;
  const template   = useResolvedTemplate(rawTemplate);

  const fromEval   = state?.fromEvaluation === true;
  const evalResult = state?.evaluation;
  const banner     = evalResult ? STRENGTH_BANNER[evalResult.strength] : null;

  const handleComplete = (answers: QuestionnaireAnswers) => {
    navigate("/intake/hp-action/next-steps", { state: { answers } });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* ── Header ────────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link
            to={fromEval ? "/evaluate" : "/"}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {fromEval ? "Back to evaluation" : "Back"}
          </Link>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
            HP Action
          </span>
        </div>
      </header>

      {/* ── Content ───────────────────────────────────────────── */}
      <main className="container max-w-2xl py-8">

        {/* Evaluation context banner — only shown when arriving from /evaluate */}
        {fromEval && banner && (
          <div className={`flex items-start gap-3 p-4 rounded-xl border mb-6 ${banner.cls}`}>
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-sm font-semibold">{banner.text}</p>
          </div>
        )}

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
                Fill out the information below to prepare your Tenant's Request for
                Inspection (CIV-LT-61). Takes about 10 minutes.
                Your progress is saved automatically.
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