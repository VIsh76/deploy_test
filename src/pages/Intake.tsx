import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Questionnaire from "@/components/Questionnaires";
import { useResolvedTemplate } from "@/components/Questionnaires/resolveTemplate";
import type { QuestionnaireAnswers, QuestionnaireTemplate } from "@/components/Questionnaires/types";
import type { HPActionEvaluation } from "@/hooks/useCaseEvaluation";
import { createTimeline, saveTimeline, loadTimeline, clearTimeline } from "@/components/legaltypes/timeline";
import type { CaseTypeId } from "@/components/legaltypes/case-type";

import securityDepositJson from "@/data/questionnaires/hp-action.json";
import depositClaimJson    from "@/data/questionnaires/deposit-claim.json";

// ── Registry ────────────────────────────────────────────────────────────────

interface IntakeConfig {
  template:   QuestionnaireTemplate;
  storageKey: string;
  templateId: string;
  caseType:   CaseTypeId;
  badge:      string;
  backTo:     string;
}

const INTAKE_CONFIGS: Record<string, IntakeConfig> = {
  "hp-action": {
    template:   securityDepositJson as unknown as QuestionnaireTemplate,
    storageKey: "recourse_intake_hp_action",
    templateId: "hp_action",
    caseType:   "housing",
    badge:      "HP Action",
    backTo:     "/evaluate",
  },
  "deposit": {
    template:   depositClaimJson as unknown as QuestionnaireTemplate,
    storageKey: "recourse_deposit_draft",
    templateId: "deposit_claim",
    caseType:   "small_claim",
    badge:      "Security Deposit",
    backTo:     "/start",
  },
};

// ── Evaluation banner (HP Action only) ──────────────────────────────────────

const STRENGTH_BANNER: Record<string, { text: string; cls: string }> = {
  strong:   { text: "Your evaluation looks strong — let's get your documents ready.",             cls: "bg-success/8 border-success/25 text-success" },
  moderate: { text: "Based on your evaluation, you likely qualify for an HP Action.",              cls: "bg-primary/8 border-primary/20 text-primary" },
  weak:     { text: "You may qualify — complete the intake and we'll walk you through next steps.", cls: "bg-warning/8 border-warning/25 text-warning" },
};

interface LocationState {
  fromEvaluation?: boolean;
  evaluation?:     HPActionEvaluation;
}

// ── Error state ──────────────────────────────────────────────────────────────

function ErrorState({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4 max-w-sm">
        <p className="text-foreground font-semibold">{message}</p>
        <Button asChild variant="outline"><Link to="/start">Go back</Link></Button>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function Intake() {
  const { claimType } = useParams<{ claimType: string }>();
  const navigate      = useNavigate();
  const location      = useLocation();
  const state         = location.state as LocationState | null;

  const config = claimType ? INTAKE_CONFIGS[claimType] : undefined;
  if (!config) {
    return <ErrorState message={`Unknown intake type: "${claimType}".`} />;
  }

  const template     = useResolvedTemplate(config.template);
  const fromEval     = state?.fromEvaluation === true;
  const evalResult   = state?.evaluation;
  const banner       = evalResult ? STRENGTH_BANNER[evalResult.strength] : null;

  const handleComplete = (answers: QuestionnaireAnswers) => {
    if (loadTimeline()) clearTimeline();
    saveTimeline(createTimeline(answers, config.caseType));
    navigate(`/intake/${claimType}/summary`, {
      state: { answers, templateId: config.templateId },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-2xl py-4 flex items-center justify-between">
          <Link
            to={fromEval ? "/evaluate" : config.backTo}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {fromEval ? "Back to evaluation" : "Back"}
          </Link>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
            {config.badge}
          </span>
        </div>
      </header>

      <main className="container max-w-2xl py-8">

        {fromEval && banner && (
          <div className={`flex items-start gap-3 p-4 rounded-xl border mb-6 ${banner.cls}`}>
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-sm font-semibold">{banner.text}</p>
          </div>
        )}

        {!template ? (
          <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
            <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <span className="text-sm font-medium">Loading template…</span>
          </div>
        ) : (
          <Questionnaire
            template={template}
            storageKey={config.storageKey}
            onComplete={handleComplete}
          />
        )}

      </main>
    </div>
  );
}
