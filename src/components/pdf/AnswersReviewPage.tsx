import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, FileText, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

/**
 * ANSWERS REVIEW PAGE  (dev tool)
 *
 * Reached via: navigate("/dev/questionnaires/answers-review", { state: { answers, templateId } })
 *
 * Shows a formatted JSON of all answers + a button to proceed to PDF generation.
 */

interface LocationState {
  answers: QuestionnaireAnswers;
  templateId: string;
}

export default function AnswersReviewPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state    = location.state as LocationState | null;
  const [copied, setCopied] = useState(false);

  // ── Debug log on mount — always runs before any early return ──────────────
  useEffect(() => {
    console.log("📋 AnswersReviewPage mounted");
    console.log("  state:", state);
    if (state?.answers) {
      console.log("  templateId:", state.templateId);
      console.log("  answers:", state.answers);
      const total  = Object.keys(state.answers).length;
      const filled = Object.values(state.answers).filter(v =>
        v !== undefined && v !== null && v !== "" &&
        !(Array.isArray(v) && v.length === 0)
      ).length;
      console.log(`  fields filled: ${filled} / ${total}`);
    } else {
      console.warn("  ⚠️ No state — navigated here directly or state was lost");
    }
  }, []);

  // ── Guard ─────────────────────────────────────────────────────────────────
  if (!state?.answers) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-muted-foreground">No answers to display.</p>
          <Button asChild variant="outline"><Link to="/dev">← Dev Hub</Link></Button>
        </div>
      </div>
    );
  }

  const { answers, templateId } = state;
  const json = JSON.stringify(answers, null, 2);

  const copy = async () => {
    await navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const goToPDF = () => {
    navigate(`/pdf/${templateId}`, { state: { answers, templateId } });
  };

  const total  = Object.keys(answers).length;
  const filled = Object.values(answers).filter(v =>
    v !== undefined && v !== null && v !== "" &&
    !(Array.isArray(v) && v.length === 0)
  ).length;

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-3xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded-full">
            Answers Review — dev
          </span>
          <Button onClick={goToPDF} size="sm" className="gap-2">
            <FileText className="w-4 h-4" />
            Generate PDF →
          </Button>
        </div>
      </header>

      <main className="container max-w-3xl py-8 space-y-6">

        {/* Stats */}
        <div className="flex items-center gap-6 flat-card">
          <div>
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Template</p>
            <p className="font-bold text-foreground mt-0.5">{templateId}</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div>
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Fields answered</p>
            <p className="font-bold text-foreground mt-0.5">{filled} / {total}</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex-1">
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${Math.round((filled / Math.max(total, 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* JSON viewer */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
              Raw answers object
            </p>
            <button
              onClick={copy}
              className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-muted"
            >
              {copied
                ? <><Check className="w-3.5 h-3.5 text-emerald-500" />Copied!</>
                : <><Copy className="w-3.5 h-3.5" />Copy JSON</>
              }
            </button>
          </div>
          <pre
            className="w-full overflow-auto rounded-2xl border border-border bg-zinc-950 text-zinc-200 text-xs p-6 leading-relaxed"
            style={{ maxHeight: "60vh" }}
          >
            <code>{json}</code>
          </pre>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button onClick={goToPDF} className="gap-2">
            <FileText className="w-4 h-4" />
            Open PDF Generator
          </Button>
          <Button variant="outline" onClick={() => navigate(-1)}>
            ← Back to questionnaire
          </Button>
        </div>

      </main>
    </div>
  );
}