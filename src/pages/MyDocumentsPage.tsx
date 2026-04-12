import { useEffect, useState }       from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Scale, CalendarClock, Banknote,
  FolderOpen, FileText, Download, Loader2,
  AlertTriangle, RotateCcw,
} from "lucide-react";
import { Button }              from "@/components/ui/button";
import { usePDFGeneration }    from "@/components/pdf/usePDFGeneration";
import { useDocGeneration }    from "@/components/pdf/useDocGeneration";
import { PDF_FORMS }           from "@/components/pdf/forms";
import { DOC_REGISTRY }        from "@/components/pdf/doc-templates";
import type { PDFFormConfig }  from "@/components/pdf/types";
import type { DocGenConfig }   from "@/components/pdf/docgen";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";

// ── Document entry types ──────────────────────────────────────────────────────

type DocumentEntry =
  | { kind: "form";   id: string; label: string; description: string; formConfig: PDFFormConfig }
  | { kind: "docgen"; id: string; label: string; description: string; docConfig:  DocGenConfig  };

interface LocationState {
  answers:          QuestionnaireAnswers;
  templateId:       string;
  /** When set (passed from a SubStep generateDoc button), pre-selects this document. */
  selectedDocId?:   string;
  /** When set, documents from this template are appended to the list (without replacing the original). */
  extraTemplateId?: string;
}

// ── Build document list ───────────────────────────────────────────────────────

function buildDocuments(templateId: string, extraTemplateId?: string): DocumentEntry[] {
  const docs: DocumentEntry[] = [];
  const seenIds = new Set<string>();

  const addDocs = (tid: string, isExtra: boolean) => {
    if (!isExtra) {
      const formConfig = PDF_FORMS[tid];
      if (formConfig) {
        docs.push({
          kind:        "form",
          id:          "summary",
          label:       "Court Filing Summary",
          description: "Your completed court filing form, ready to bring to the clerk's window.",
          formConfig,
        });
        seenIds.add("summary");
      }
    }
    for (const dc of DOC_REGISTRY[tid] ?? []) {
      if (!seenIds.has(dc.id)) {
        docs.push({ kind: "docgen", id: dc.id, label: dc.name, description: dc.description, docConfig: dc });
        seenIds.add(dc.id);
      }
    }
  };

  addDocs(templateId, false);
  if (extraTemplateId && extraTemplateId !== templateId) addDocs(extraTemplateId, true);

  return docs;
}

// ── Shared preview shell ──────────────────────────────────────────────────────

function PreviewShell({
  label, description, previewUrl, status, error,
  onDownload, onRetry,
}: {
  label:      string;
  description: string;
  previewUrl?: string;
  status:     "idle" | "generating" | "ready" | "error";
  error?:     string | null;
  onDownload: () => void;
  onRetry:    () => void;
}) {
  return (
    <div className="flex flex-col gap-4" style={{ height: "calc(100vh - 130px)" }}>
      {/* Toolbar */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-foreground">{label}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <Button size="sm" className="gap-2 shrink-0" onClick={onDownload} disabled={status !== "ready"}>
          <Download className="w-4 h-4" />
          Download
        </Button>
      </div>

      {/* Preview area */}
      <div className="flex-1 rounded-2xl border border-border overflow-hidden bg-muted/30 relative">

        {status === "generating" && (
          <div className="absolute inset-0 flex items-center justify-center gap-3">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <p className="text-sm font-semibold text-foreground">Generating…</p>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8">
            <AlertTriangle className="w-8 h-8 text-warning" />
            <p className="text-sm text-muted-foreground text-center">{error}</p>
            <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
              <RotateCcw className="w-3.5 h-3.5" /> Retry
            </Button>
          </div>
        )}

        {status === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">Select a document to preview it.</p>
          </div>
        )}

        {status === "ready" && previewUrl && (
          <iframe src={previewUrl} className="w-full h-full" title={label} />
        )}
      </div>
    </div>
  );
}

// ── Preview panels (one per document kind) ────────────────────────────────────

function FormPreviewPanel({ doc, answers }: { doc: Extract<DocumentEntry, { kind: "form" }>; answers: QuestionnaireAnswers }) {
  const { state, generate, download } = usePDFGeneration(doc.formConfig, answers);
  useEffect(() => { generate(); }, [doc.id]);
  return (
    <PreviewShell
      label={doc.label} description={doc.description}
      previewUrl={state.result?.previewUrl ?? undefined}
      status={state.status} error={state.error}
      onDownload={download} onRetry={generate}
    />
  );
}

function DocGenPreviewPanel({ doc, answers }: { doc: Extract<DocumentEntry, { kind: "docgen" }>; answers: QuestionnaireAnswers }) {
  const { state, generate, download } = useDocGeneration(doc.docConfig, answers);
  useEffect(() => { generate(); }, [doc.id]);
  return (
    <PreviewShell
      label={doc.label} description={doc.description}
      previewUrl={state.result?.previewUrl ?? undefined}
      status={state.status} error={state.error}
      onDownload={download} onRetry={generate}
    />
  );
}

function PreviewPanel({ doc, answers }: { doc: DocumentEntry; answers: QuestionnaireAnswers }) {
  if (doc.kind === "form")   return <FormPreviewPanel   key={doc.id} doc={doc} answers={answers} />;
  if (doc.kind === "docgen") return <DocGenPreviewPanel key={doc.id} doc={doc} answers={answers} />;
  return null;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyDocumentsPage() {
  const location      = useLocation();
  const navigate      = useNavigate();
  const { claimType } = useParams<{ claimType: string }>();
  const state         = location.state as LocationState | null;

  const answers         = state?.answers         ?? {};
  const templateId      = state?.templateId      ?? "";
  const extraTemplateId = state?.extraTemplateId;

  const docs = buildDocuments(templateId, extraTemplateId);
  const [selectedId, setSelectedId] = useState<string>(
    state?.selectedDocId && docs.some(d => d.id === state.selectedDocId)
      ? state.selectedDocId
      : (docs[0]?.id ?? ""),
  );

  const selectedDoc = docs.find(d => d.id === selectedId) ?? docs[0] ?? null;

  const navTo = (path: string) => navigate(`/intake/${claimType}/${path}`, { state });

  return (
    <div className="min-h-screen bg-background pb-16">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-3xl py-4 flex items-center justify-between">

          <button
            onClick={() => navTo("legal-process")}
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <nav className="flex items-center gap-1">
            <button onClick={() => navTo("legal-process")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2">
              <Scale className="w-4 h-4" />
              Legal Process
            </button>
            <span className="text-muted-foreground/40">|</span>
            <button onClick={() => navTo("timeline")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2">
              <CalendarClock className="w-4 h-4" />
              My Timeline
            </button>
            <span className="text-muted-foreground/40">|</span>
            <button onClick={() => navTo("getmymoney")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2">
              <Banknote className="w-4 h-4" />
              Get My Money
            </button>
            <span className="text-muted-foreground/40">|</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground px-2">
              <FolderOpen className="w-4 h-4 text-primary" />
              My Documents
            </span>
          </nav>

        </div>
      </header>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="container max-w-6xl py-8">

        {docs.length === 0 ? (
          <div className="text-center py-20 space-y-2">
            <FolderOpen className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="font-semibold text-foreground">No documents available.</p>
            <p className="text-sm text-muted-foreground">
              Complete the intake questionnaire to generate your documents.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

            {/* ── Left: document list ─────────────────────────────────── */}
            <aside className="lg:col-span-1 space-y-3">
              <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-primary" />
                My Documents
              </h1>
              <p className="text-xs text-muted-foreground">
                Click a document to preview it on the right.
              </p>

              <div className="space-y-2 pt-1">
                {docs.map(doc => {
                  const isSelected = doc.id === selectedId;
                  return (
                    <button
                      key={doc.id}
                      onClick={() => setSelectedId(doc.id)}
                      className={`w-full text-left rounded-xl border-2 px-4 py-3 transition-colors space-y-0.5 ${
                        isSelected
                          ? "border-primary bg-primary/8"
                          : "border-border bg-card hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileText className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                        <p className={`text-sm font-semibold truncate ${isSelected ? "text-primary" : "text-foreground"}`}>
                          {doc.label}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed pl-6">
                        {doc.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* ── Right: preview ──────────────────────────────────────── */}
            <main className="lg:col-span-2">
              {selectedDoc && <PreviewPanel doc={selectedDoc} answers={answers} />}
            </main>

          </div>
        )}

        <p className="text-xs text-muted-foreground text-center pt-10">
          Recourse is not a law firm and does not provide legal advice.
        </p>
      </div>
    </div>
  );
}
