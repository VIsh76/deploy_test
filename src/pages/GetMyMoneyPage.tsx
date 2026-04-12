import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Banknote, CalendarClock, Clock, XCircle, Scale, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import LegalProcess from "@/components/legal-process/LegalProcess";
import { getTrialOutcome } from "@/components/legal-process/substepHelpers";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

interface LocationState {
  answers:    QuestionnaireAnswers;
  templateId: string;
}

export default function GetMyMoneyPage() {
  const location      = useLocation();
  const navigate      = useNavigate();
  const { claimType } = useParams<{ claimType: string }>();
  const state         = location.state as LocationState | null;

  // Map the questionnaire templateId to the trial flags storage key.
  // For now only deposit_claim is wired, but others can be added here.
  const trialTemplateId = state?.templateId ?? "deposit_claim";
  const { trial_over, trial_won } = getTrialOutcome(trialTemplateId);

  const answers = state?.answers ?? {};

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-3xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <nav className="flex items-center gap-1">
            <button
              onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <Scale className="w-4 h-4" />
              Legal Process
            </button>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/timeline`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <CalendarClock className="w-4 h-4" />
              My Timeline
            </button>
            <span className="text-muted-foreground/40">|</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground px-2">
              <Banknote className="w-4 h-4 text-primary" />
              Get My Money
            </span>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/documents`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <FolderOpen className="w-4 h-4" />
              My Documents
            </button>
          </nav>
        </div>
      </header>

      <div className="container max-w-3xl py-8 space-y-2">

        {/* ── Waiting state: trial not over ─────────────────────────────── */}
        {!trial_over && (
          <div className="premium-card flex flex-col items-center text-center gap-4 py-12">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
              <Clock className="w-7 h-7 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-foreground">Waiting for the outcome</h1>
              <p className="text-sm text-muted-foreground max-w-sm">
                This page will unlock once your hearing is complete and an outcome has been
                recorded. Go back to the Legal Process and select your hearing result.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
            >
              Go to Legal Process
            </Button>
          </div>
        )}

        {/* ── Lost state: trial over but not won ────────────────────────── */}
        {trial_over && !trial_won && (
          <div className="premium-card flex flex-col items-center text-center gap-4 py-12">
            <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
              <XCircle className="w-7 h-7 text-destructive" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-foreground">Case not won</h1>
              <p className="text-sm text-muted-foreground max-w-sm">
                Because you did not win your hearing, there is no judgment to collect on.
                Return to the Legal Process for next steps — you may still be able to appeal.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate(`/intake/${claimType}/legal-process`, { state })}
            >
              Go to Legal Process
            </Button>
          </div>
        )}

        {/* ── Won: show the collection workflow ─────────────────────────── */}
        {trial_over && trial_won && (
          <>
            <h1 className="text-xl font-bold text-foreground">Retrieve Your Money</h1>
            <p className="text-sm text-muted-foreground mb-6">
              You won — now follow these steps to collect the judgment amount from the defendant.
            </p>
            <LegalProcess templateId="retrieve_the_money" answers={answers} />
          </>
        )}

        <p className="text-xs text-muted-foreground text-center pt-6">
          Recourse is not a law firm and does not provide legal advice.
        </p>
      </div>
    </div>
  );
}
