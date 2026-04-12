import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Scale, CalendarClock, Banknote, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import LegalProcess from "@/components/legal-process/LegalProcess";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

interface LocationState {
  answers:    QuestionnaireAnswers;
  templateId: string;
}

export default function LegalProcessPage() {
  const location   = useLocation();
  const navigate   = useNavigate();
  const { claimType } = useParams<{ claimType: string }>();
  const state      = location.state as LocationState | null;

  if (!state?.answers || !state?.templateId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4 max-w-sm">
          <p className="text-foreground font-semibold">
            This page must be reached from the summary page.
          </p>
          <Button asChild variant="outline"><Link to="/">Go home</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16">
     {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-3xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(`/intake/${claimType}/summary`, { state })}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to summary
          </button>
          <nav className="flex items-center gap-1">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground px-2">
              <Scale className="w-4 h-4 text-primary" />
              Legal Process
            </span>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/timeline`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <CalendarClock className="w-4 h-4" />
              My Timeline
            </button>
            <span className="text-muted-foreground/40">|</span>
            <button
              onClick={() => navigate(`/intake/${claimType}/getmymoney`, { state })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2"
            >
              <Banknote className="w-4 h-4" />
              Get My Money
            </button>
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
        <h1 className="text-xl font-bold text-foreground">Your Next Steps</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Work through each phase below. Check off items as you complete them — your progress is saved automatically.
        </p>

        <LegalProcess templateId={state.templateId} answers={state.answers} />

        <p className="text-xs text-muted-foreground text-center pt-6">
          Recourse is not a law firm and does not provide legal advice.
        </p>
      </div>
    </div>
  );
}
