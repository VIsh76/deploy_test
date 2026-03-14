import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Check, AlertTriangle } from "lucide-react";

/**
 * DEV QUESTIONNAIRE VIEWER
 * Route: /dev/questionnaire
 *
 * Visualizes the current form state as formatted JSON.
 * Accessed via DevToolbar "Export JSON Viewer" button, which encodes
 * the form data into the URL: /dev/questionnaire?data=<encoded JSON>
 *
 * Register in App.tsx (inside a DEV guard):
 *
 *   {import.meta.env.DEV && (
 *     <Route path="/dev/questionnaire" element={<DevQuestionnaireViewer />} />
 *   )}
 *
 * You can also call exportQuestionnaire(formData) programmatically:
 *
 *   import { exportQuestionnaire } from "@/pages/DevQuestionnaireViewer";
 *   exportQuestionnaire(formData);  // opens the viewer in a new tab
 */

// ─── Programmatic helper ─────────────────────────────────────────────────────

/**
 * Opens the JSON viewer in a new tab with the provided data.
 * Call this at the end of a test run or from any component.
 *
 * @example
 *   import { exportQuestionnaire } from "@/pages/DevQuestionnaireViewer";
 *   exportQuestionnaire(formData);
 */
export function exportQuestionnaire(data: unknown): void {
  if (!import.meta.env.DEV) {
    console.warn("[DevViewer] exportQuestionnaire() called outside of DEV mode — no-op.");
    return;
  }
  const encoded = encodeURIComponent(JSON.stringify(data, null, 2));
  window.open(`/dev/questionnaire?data=${encoded}`, "_blank");
}

// ─── Page component ──────────────────────────────────────────────────────────

const DevQuestionnaireViewer = () => {
  const [parsed, setParsed] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("data");

    if (!raw) {
      // Also check localStorage for the most recent HP Action or Intake draft
      const hp = localStorage.getItem("recourse_hp_action_draft");
      const intake = localStorage.getItem("recourse_intake_draft");
      const nyc = localStorage.getItem("recourse_nyc_draft");
      const fallback = hp || intake || nyc;

      if (fallback) {
        try {
          setParsed(JSON.parse(fallback));
        } catch {
          setError("Could not parse localStorage draft.");
        }
      } else {
        setError("No data provided. Pass ?data= in the URL or have an active draft in localStorage.");
      }
      return;
    }

    try {
      setParsed(JSON.parse(decodeURIComponent(raw)));
    } catch {
      setError("Could not parse the provided data. Make sure it is valid JSON.");
    }
  }, []);

  const jsonString = parsed ? JSON.stringify(parsed, null, 2) : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Hard gate
  if (!import.meta.env.DEV) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <p className="text-destructive font-bold">
          This page is only available in development mode.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-mono">
      {/* Header */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to app
          </Link>
          <span className="text-zinc-700">|</span>
          <span className="text-yellow-400 font-bold text-sm">
            🧪 Dev — Questionnaire Viewer
          </span>
        </div>

        {parsed && (
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              copied
                ? "bg-green-600 text-white"
                : "bg-zinc-700 hover:bg-zinc-600 text-zinc-200"
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied!" : "Copy JSON"}
          </button>
        )}
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Error state */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-950 border border-red-800 rounded-xl mb-6">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Data summary */}
        {parsed && typeof parsed === "object" && parsed !== null && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                { label: "Fields", value: Object.keys(parsed).length },
                {
                  label: "Step",
                  value: (parsed as Record<string, unknown>).currentStep ?? "—",
                },
                {
                  label: "Last saved",
                  value: (parsed as Record<string, unknown>).lastSavedAt
                    ? new Date(
                        (parsed as Record<string, unknown>).lastSavedAt as string
                      ).toLocaleTimeString()
                    : "—",
                },
                {
                  label: "Conditions",
                  value: Array.isArray((parsed as Record<string, unknown>).conditions)
                    ? ((parsed as Record<string, unknown>).conditions as unknown[]).length
                    : "—",
                },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="bg-zinc-800 rounded-xl px-4 py-3 border border-zinc-700"
                >
                  <p className="text-zinc-500 text-xs mb-1">{label}</p>
                  <p className="text-yellow-400 font-bold text-lg">{String(value)}</p>
                </div>
              ))}
            </div>

            {/* Field-by-field table */}
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 mb-6 overflow-hidden">
              <div className="px-4 py-2 bg-zinc-800 border-b border-zinc-700 text-zinc-400 text-xs font-bold grid grid-cols-3">
                <span>Field</span>
                <span>Type</span>
                <span>Value</span>
              </div>
              <div className="divide-y divide-zinc-800">
                {Object.entries(parsed as Record<string, unknown>).map(([key, val]) => {
                  const type = Array.isArray(val) ? "array" : typeof val;
                  const display =
                    type === "object" || type === "array"
                      ? JSON.stringify(val)
                      : String(val);

                  return (
                    <div
                      key={key}
                      className="px-4 py-2.5 grid grid-cols-3 gap-2 hover:bg-zinc-800/50 transition-colors"
                    >
                      <span className="text-sky-300 truncate">{key}</span>
                      <span className="text-zinc-500">{type}</span>
                      <span
                        className={`truncate ${
                          val === "" || val === null || val === undefined
                            ? "text-zinc-600 italic"
                            : "text-green-300"
                        }`}
                      >
                        {display === "" ? "(empty)" : display}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Raw JSON */}
        {parsed && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
            <div className="px-4 py-2 bg-zinc-800 border-b border-zinc-700 flex items-center justify-between">
              <span className="text-zinc-400 text-xs font-bold">Raw JSON</span>
            </div>
            <pre className="p-4 text-sm text-green-300 overflow-x-auto leading-relaxed">
              {jsonString}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
};

export default DevQuestionnaireViewer;
