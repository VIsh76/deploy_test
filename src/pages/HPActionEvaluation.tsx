import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import { evaluateHPAction } from "@/hooks/useCaseEvaluation";
import type { HPActionEvaluation as HPActionEvaluationType } from "@/hooks/useCaseEvaluation";
import CaseEvaluationResult from "@/components/case-evaluation/CaseEvaluationResult";
import templateJson from "@/components/Questionnaires/templates/case-evaluation.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * HP ACTION EVALUATION PAGE
 *
 * Route: /intake/hp-action/evaluation
 *
 * Flow A — eligible:
 *   Questionnaire → evaluateHPAction() → eligible=true
 *     → navigate("/intake/hp-action", { state: { fromEvaluation: true, evaluation } })
 *
 * Flow B — ineligible or weak:
 *   Questionnaire → evaluateHPAction() → eligible=false (or strength=weak)
 *     → show CaseEvaluationResult with reasons + alternatives
 */
export default function HPActionEvaluation() {
  const navigate = useNavigate();
  const template = useResolvedTemplate(rawTemplate);
  const [result, setResult] = useState<HPActionEvaluationType | null>(null);

  const handleComplete = (answers: QuestionnaireAnswers) => {
    const evaluation = evaluateHPAction(answers);

    if (evaluation.eligible) {
      navigate("/intake/hp-action", {
        state: { fromEvaluation: true, evaluation },
      });
      return;
    }

    setResult(evaluation);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartOver = () => {
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* ── Header ───────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
            Case Evaluation
          </span>
        </div>
      </header>

      {/* ── Content ──────────────────────────────────────────── */}
      <main className="container max-w-2xl py-8">

        {!template && !result && (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading…</span>
          </div>
        )}

        {template && !result && (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Is an HP Action right for your situation?
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Answer 3 short steps — about 2 minutes. If you qualify, we'll
                take you straight to the intake form.
              </p>
            </div>

            <Questionnaire
              template={template}
              storageKey="recourse_case_eval"
              onComplete={handleComplete}
            />
          </>
        )}

        {result && (
          <CaseEvaluationResult
            result={result}
            onStartOver={handleStartOver}
          />
        )}

      </main>
    </div>
  );
}
