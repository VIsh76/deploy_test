import { useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import { evaluateHPAction } from "@/hooks/useCaseEvaluation";
import type { HPActionEvaluation } from "@/hooks/useCaseEvaluation";
import CaseEvaluationResult from "@/components/case-evaluation/CaseEvaluationResult";
import ProcessingLoader from "@/components/utils/ProcessingLoader";
import { Button } from "@/components/ui/button";
import { ArrowRight, FileText } from "lucide-react";
import templateJson from "@/components/Questionnaires/templates/case-evaluation.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;

/**
 * CASE EVALUATION PAGE
 *
 * Route: /evaluate
 *
 * States:
 *   "questionnaire"  → Questionnaire is shown
 *   "loading"        → ProcessingLoader (fake analysis, 3 s)
 *   "strong_prompt"  → Full-screen prompt asking user to file with us
 *   "result"         → CaseEvaluationResult (ineligible / weak only)
 *
 * Flow A — strong / moderate:
 *   questionnaire → loading (3 s) → strong_prompt
 *     → "File with Recourse" → navigate /intake/hp-action
 *     → "I'll handle it myself" → navigate /intake/hp-action (same, no state diff)
 *
 * Flow B — weak:
 *   questionnaire → loading (3 s) → strong_prompt (with softer copy)
 *     → same two buttons
 *
 * Flow C — ineligible:
 *   questionnaire → loading (3 s) → result screen (no CTA to intake)
 */

type PageState = "questionnaire" | "loading" | "strong_prompt" | "result";

const LOADER_MESSAGES = [
  "Reviewing eligibility…",
  "Reviewing available evidence…",
];

// Copy variants per strength
const PROMPT_COPY: Record<string, { headline: string; sub: string }> = {
  strong: {
    headline: "Your case looks strong.",
    sub:      "Based on what you shared, you have clear grounds for an HP Action. Recourse can guide you through every step of filing.",
  },
  moderate: {
    headline: "You likely qualify for an HP Action.",
    sub:      "Your situation meets the key criteria. Recourse will walk you through the intake and generate your court-ready documents.",
  },
  weak: {
    headline: "You may have a case.",
    sub:      "There are a few things to address first, but you can still proceed. Recourse will flag them during the intake.",
  },
};

export default function CaseEvaluation() {
  const navigate  = useNavigate();
  const template  = useResolvedTemplate(rawTemplate);

  const [pageState, setPageState] = useState<PageState>("questionnaire");
  const [evaluation, setEvaluation] = useState<HPActionEvaluation | null>(null);
  const [answers, setAnswers]       = useState<QuestionnaireAnswers | null>(null);

  // ── Step 1: questionnaire completes ────────────────────────────────────
  const handleComplete = (ans: QuestionnaireAnswers) => {
    const ev = evaluateHPAction(ans);
    setAnswers(ans);
    setEvaluation(ev);
    setPageState("loading");   // show loader first
  };

  // ── Step 2: loader finishes ─────────────────────────────────────────────
  const handleLoaderDone = useCallback(() => {
    if (!evaluation) return;
    if (!evaluation.eligible) {
      setPageState("result");
    } else {
      setPageState("strong_prompt");
    }
  }, [evaluation]);

  // ── Step 3a: user wants to file with Recourse ───────────────────────────
  const handleFileWithUs = () => {
    navigate("/intake/hp-action", {
      state: { fromEvaluation: true, evaluation },
    });
  };

  // ── Step 3b: user wants to start over ──────────────────────────────────
  const handleStartOver = () => {
    setPageState("questionnaire");
    setEvaluation(null);
    setAnswers(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const promptCopy = evaluation
    ? (PROMPT_COPY[evaluation.strength] ?? PROMPT_COPY.moderate)
    : PROMPT_COPY.moderate;

  return (
    <>
      {/* ── ProcessingLoader overlay ─────────────────────────────────────── */}
      {pageState === "loading" && (
        <ProcessingLoader
          waitMs={2000}
          mainMessage="Evaluating your claim"
          secondaryMessages={LOADER_MESSAGES}
          onComplete={handleLoaderDone}
        />
      )}

      {/* ── Strong-case prompt ───────────────────────────────────────────── */}
      {pageState === "strong_prompt" && evaluation && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6">

          {/* Radial glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 55% 45% at 50% 48%, hsl(var(--primary)/0.07) 0%, transparent 68%)",
            }}
          />

          <div className="relative max-w-md w-full text-center space-y-6 animate-fade-in">

            {/* Icon */}
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto shadow-primary">
              <FileText className="w-7 h-7 text-primary" />
            </div>

            {/* Copy */}
            <div className="space-y-3">
              <h1 className="text-2xl font-bold text-foreground tracking-tight leading-snug">
                {promptCopy.headline}
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {promptCopy.sub}
              </p>
            </div>

            {/* Strength badge */}
            {evaluation.strength === "strong" && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-success/10 text-success border border-success/25">
                <span className="w-1.5 h-1.5 rounded-full bg-success" />
                Strong case
              </div>
            )}
            {evaluation.strength === "moderate" && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Likely qualifies
              </div>
            )}
            {evaluation.strength === "weak" && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-warning/10 text-warning border border-warning/25">
                <span className="w-1.5 h-1.5 rounded-full bg-warning" />
                Possible case
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col gap-3 pt-2">
              <Button
                variant="cta"
                size="lg"
                className="w-full"
                onClick={handleFileWithUs}
              >
                File with Recourse
                <ArrowRight className="w-4 h-4" />
              </Button>

              <button
                onClick={handleFileWithUs}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
              >
                I'll handle it myself — just show me the form
              </button>
            </div>

            {/* Start over */}
            <div className="pt-2 border-t border-border/50">
              <button
                onClick={handleStartOver}
                className="text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors"
              >
                Start over with different answers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main page shell (questionnaire + ineligible result) ────────────── */}
      <div className={pageState === "loading" || pageState === "strong_prompt" ? "invisible" : ""}>
        <div className="min-h-screen bg-background pb-16">

          <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-40">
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

          <main className="container max-w-2xl py-8">

            {/* Questionnaire */}
            {pageState === "questionnaire" && template && (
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

            {/* Ineligible result */}
            {pageState === "result" && evaluation && (
              <CaseEvaluationResult
                result={evaluation}
                onStartOver={handleStartOver}
              />
            )}

          </main>
        </div>
      </div>
    </>
  );
}