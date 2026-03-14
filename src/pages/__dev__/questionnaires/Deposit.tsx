import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Wand2, FastForward, RotateCcw } from "lucide-react";
import Questionnaire from "@/components/Questionnaires";
import { useQuestionnaire } from "@/components/Questionnaires/useQuestionnaire";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type {
  QuestionnaireAnswers,
  QuestionnaireTemplate,
  ResolvedQuestionnaireTemplate,
} from "@/components/Questionnaires/types";
import templateJson from "@/components/Questionnaires/templates/security-deposit.json";

const rawTemplate = templateJson as unknown as QuestionnaireTemplate;
const STORAGE_KEY = "dev_security_deposit_test";

// ── Dev toolbar ─────────────────────────────────────────────────────────────
// IMPORTANT: receives the already-resolved template so step counts are correct.
// Previously this called useQuestionnaire with the raw template — causing the
// toolbar to see N steps while <Questionnaire> saw N+shared steps → 140%+ progress.

interface DevToolbarProps {
  resolved: ResolvedQuestionnaireTemplate;
}

function DevToolbar({ resolved }: DevToolbarProps) {
  const { autofillStep, autofillAll, goNext, clearDraft, stepIndex, isLastStep } =
    useQuestionnaire({ template: resolved, storageKey: STORAGE_KEY, devMode: true });

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-white/15 bg-zinc-900/90 backdrop-blur-md shadow-strong">
        <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-500 pr-1">dev</span>
        <div className="w-px h-4 bg-white/10" />

        <button onClick={() => autofillStep?.()}
          title="Fill all fields on this step with fake data"
          className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5">
          <Wand2 className="w-3.5 h-3.5" /> Autofill step
        </button>

        <button onClick={() => autofillAll?.()}
          title="Fill everything and jump to the last step"
          className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5">
          <FastForward className="w-3.5 h-3.5" /> Fill all
        </button>

        <button onClick={() => goNext()} disabled={isLastStep}
          title="Advance without validating required fields"
          className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed">
          Skip →
        </button>

        <div className="w-px h-4 bg-white/10" />

        <button onClick={() => clearDraft()}
          title="Clear draft and reset to step 1"
          className="flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>

        <div className="w-px h-4 bg-white/10" />
        <span className="text-[10px] font-mono text-zinc-500">
          step {stepIndex + 1}/{resolved.steps.length}
        </span>
      </div>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export default function SecurityDepositTest() {
  const navigate = useNavigate();
  const resolved = useResolvedTemplate(rawTemplate);

  const handleComplete = (answers: QuestionnaireAnswers) => {
    navigate("/dev/questionnaires/answers-review", {
      state: { answers, templateId: "security_deposit" },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link to="/dev"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Dev Hub
          </Link>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded-full">
            Security Deposit — dev
          </span>
        </div>
      </header>

      <main className="container max-w-2xl py-8">
        {!resolved ? (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <span className="text-sm font-medium">Loading template…</span>
          </div>
        ) : (
          <Questionnaire
            template={resolved}
            storageKey={STORAGE_KEY}
            devMode
            onComplete={handleComplete}
          />
        )}
      </main>

      {resolved && <DevToolbar resolved={resolved} />}
    </div>
  );
}