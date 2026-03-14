import { useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  Download, ArrowLeft, FileText, CheckCircle2,
  AlertTriangle, Loader2, ExternalLink, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePDFGeneration } from "./usePDFGeneration";
import { PDF_FORMS } from "./forms";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

/**
 * PDF VIEWER PAGE
 *
 * Reached after a questionnaire completes:
 *
 *   navigate("/pdf/hp_action", {
 *     state: { answers, templateId: "hp_action" }
 *   });
 *
 * - Auto-generates PDF on mount
 * - Shows inline preview via <iframe>
 * - Download button
 * - Next steps guidance
 */

interface LocationState {
  answers: QuestionnaireAnswers;
  templateId: string;
}

export default function PDFViewerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state    = location.state as LocationState | null;

  if (!state?.answers || !state?.templateId) {
    return <ErrorState message="This page must be reached by completing a questionnaire." />;
  }

  const config = PDF_FORMS[state.templateId];
  if (!config) {
    return <ErrorState message={`No PDF form configured for "${state.templateId}".`} />;
  }

  const { state: pdfState, generate, download } = usePDFGeneration(config, state.answers);

  useEffect(() => { generate(); }, []);

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-4xl py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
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

        {/* Generating */}
        {pdfState.status === "generating" && (
          <div className="premium-card flex items-center gap-4 py-10 justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <p className="font-semibold text-foreground">Generating your PDF…</p>
          </div>
        )}

        {/* Error */}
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

        {/* Success banner */}
        {pdfState.status === "ready" && (
          <div className="info-block flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">Your document is ready</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Download the PDF and bring it to Housing Court. Filing is free.
              </p>
            </div>
          </div>
        )}

        {/* Inline preview */}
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

        {/* Actions */}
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

        {/* Next steps */}
        {pdfState.status === "ready" && (
          <NextSteps templateId={state.templateId} />
        )}

      </div>
    </div>
  );
}

// ── Error state ────────────────────────────────────────────────────────────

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

// ── Next steps ─────────────────────────────────────────────────────────────

const HP_ACTION_STEPS = [
  {
    title: "File in Housing Court",
    body:  "Bring your completed form to the Housing Court clerk's office in your borough. Filing is free.",
    link:  { url: "https://www.nycourts.gov/courts/nyc/housing/", label: "Find your borough courthouse" },
  },
  {
    title: "HPD inspection",
    body:  "An HPD inspector will visit during your selected time windows. Make sure someone is home.",
  },
  {
    title: "Violations issued",
    body:  "If violations are found, HPD will issue them. Your landlord must correct them by the set deadlines.",
  },
  {
    title: "Court date",
    body:  "On your court date, the judge reviews the inspection results and can order repairs.",
  },
];

const SECURITY_DEPOSIT_STEPS = [
  {
    title: "Send the demand letter",
    body:  "Mail or email this letter to your landlord. Give them 14 days to respond. Keep proof of delivery.",
  },
  {
    title: "No response? File in Small Claims Court",
    body:  "File in Small Claims Court for up to $10,000. The filing fee is $15–$20.",
    link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court info" },
  },
  {
    title: "Attend your hearing",
    body:  "Bring your lease, photos, receipts, and this letter. Most deposit cases are decided same day.",
  },
];

const NYC_CIVIL_COURT_STEPS = [
  {
    title: "File your claim",
    body:  "Bring your completed Statement of Claim to the Small Claims clerk's office in your borough. The filing fee is $15–$20 for claims up to $1,000, and $20–$30 for larger claims.",
    link:  { url: "https://www.nycourts.gov/courts/nyc/smallclaims/", label: "NYC Small Claims Court info" },
  },
  {
    title: "Serve the defendant",
    body:  "The court will mail a notice to the defendant. Make sure the address you provided is accurate — a P.O. Box is not acceptable.",
  },
  {
    title: "Attend your hearing",
    body:  "Bring all supporting documents: receipts, photos, contracts, correspondence. Hearings are informal — just explain your case clearly to the judge.",
  },
  {
    title: "Collect your judgment",
    body:  "If you win, the court issues a judgment. If the defendant doesn't pay voluntarily, you can pursue collection through wage garnishment or bank levy.",
  },
];

function NextSteps({ templateId }: { templateId: string }) {
  const steps =
    templateId === "hp_action"       ? HP_ACTION_STEPS :
    templateId === "nyc_civil_court" ? NYC_CIVIL_COURT_STEPS :
                                       SECURITY_DEPOSIT_STEPS;
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-foreground">What happens next</h2>
      <div className="space-y-3">
        {steps.map((step, i) => (
          <div key={i} className="flex gap-4 flat-card">
            <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center shrink-0 text-sm font-bold">
              {i + 1}
            </div>
            <div>
              <p className="font-semibold text-foreground">{step.title}</p>
              <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{step.body}</p>
              {"link" in step && step.link && (
                <a href={step.link.url} target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1 text-xs text-primary font-semibold mt-1.5 hover:underline">
                  {step.link.label} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground/60 leading-relaxed pt-2">
        Recourse is not a law firm and does not provide legal advice.
      </p>
    </div>
  );
}