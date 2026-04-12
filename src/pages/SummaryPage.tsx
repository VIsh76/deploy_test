import { useEffect } from "react";
import { useLocation, useNavigate, Link, useParams } from "react-router-dom";
import {
  Download, ArrowLeft, FileText, CheckCircle2,
  AlertTriangle, Loader2, RotateCcw, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePDFGeneration } from "@/components/pdf/usePDFGeneration";
import { PDF_FORMS } from "@/components/pdf/forms";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

interface LocationState {
  answers:    QuestionnaireAnswers;
  templateId: string;
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4 max-w-sm">
        <AlertTriangle className="w-12 h-12 text-warning mx-auto" />
        <p className="text-foreground font-semibold">{message}</p>
        <Button asChild variant="outline"><Link to="/">Go home</Link></Button>
      </div>
    </div>
  );
}

export default function SummaryPage() {
  const location   = useLocation();
  const navigate   = useNavigate();
  const { claimType } = useParams<{ claimType: string }>();
  const state      = location.state as LocationState | null;

  if (!state?.answers || !state?.templateId) {
    return <ErrorState message="This page must be reached by completing a questionnaire." />;
  }

  const config = PDF_FORMS[state.templateId];
  if (!config) {
    return <ErrorState message={`No PDF form configured for "${state.templateId}".`} />;
  }

  const { state: pdfState, generate, download } = usePDFGeneration(config, state.answers);

  useEffect(() => { generate(); }, []);

  const handleStartLegalProcess = () => {
    navigate(`/intake/${claimType}/legal-process`, {
      state: { answers: state.answers, templateId: state.templateId },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-4xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(`/intake/${claimType}`)}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-foreground truncate max-w-[240px]">
              {config.pdfFile}
            </span>
          </div>

          <Button
            onClick={download}
            disabled={pdfState.status !== "ready"}
            size="sm"
            className="gap-2"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
        </div>
      </header>

      <div className="container max-w-4xl py-8 space-y-6">

        {/* ── PDF section ───────────────────────────────────────────── */}

        {pdfState.status === "generating" && (
          <div className="premium-card flex items-center gap-4 py-10 justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <p className="font-semibold text-foreground">Generating your PDF…</p>
          </div>
        )}

        {pdfState.status === "error" && (
          <div className="warning-block flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">Generation failed</p>
              <p className="text-sm text-muted-foreground mt-0.5">{pdfState.error}</p>
            </div>
            <Button variant="outline" size="sm" onClick={generate} className="gap-2 shrink-0">
              <RotateCcw className="w-3.5 h-3.5" /> Retry
            </Button>
          </div>
        )}

        {pdfState.status === "ready" && (
          <div className="info-block flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">Your document is ready</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Download the PDF and bring it to court.
              </p>
            </div>
          </div>
        )}

        {pdfState.result?.previewUrl && (
          <div className="rounded-2xl border border-border overflow-hidden shadow-medium">
            <iframe
              src={pdfState.result.previewUrl}
              className="w-full"
              style={{ height: "70vh", minHeight: 480 }}
              title={config.pdfFile}
            />
          </div>
        )}

        {pdfState.status === "ready" && (
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={download} className="gap-2 flex-1 sm:flex-none">
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
            <Button variant="outline" onClick={generate} className="gap-2 text-muted-foreground">
              <RotateCcw className="w-3.5 h-3.5" /> Regenerate
            </Button>
          </div>
        )}

        {/* ── Legal process CTA ────────────────────────────────────── */}
        {pdfState.status === "ready" && (
          <div className="premium-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">Ready to file?</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Follow a step-by-step guide through the filing, serving, and hearing process.
              </p>
            </div>
            <Button onClick={handleStartLegalProcess} className="gap-2 shrink-0">
              Start Legal Process
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

      </div>
    </div>
  );
}
