import { useState, useCallback, useEffect } from "react";
import type { QuestionnaireAnswers } from "@/components/Questionnaires/types";
import type { DocGenConfig } from "./docgen";
import type { PDFGenerationState } from "./types";
import { GenerateDocument } from "./docgen";

/**
 * useDocGeneration
 *
 * Mirrors the usePDFGeneration hook API for template-based documents.
 * Manages the async GenerateDocument lifecycle and exposes the same
 * { state, generate, download } shape so PreviewPanel components are
 * interchangeable between form-based and template-based documents.
 *
 * Usage:
 *   const { state, generate, download } = useDocGeneration(config, answers);
 *   useEffect(() => { generate(); }, []);
 */
export function useDocGeneration(config: DocGenConfig, answers: QuestionnaireAnswers) {
  const [state, setState] = useState<PDFGenerationState>({
    status: "idle",
    result: null,
    error:  null,
  });

  // Revoke the blob URL on unmount / when it changes to avoid memory leaks
  useEffect(() => {
    return () => {
      if (state.result?.previewUrl) URL.revokeObjectURL(state.result.previewUrl);
    };
  }, [state.result?.previewUrl]);

  const generate = useCallback(async () => {
    setState({ status: "generating", result: null, error: null });
    try {
      const result = await GenerateDocument(config, answers);
      setState({ status: "ready", result, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Document generation failed.";
      console.error("❌ DocGen failed:", err);
      setState({ status: "error", result: null, error: message });
    }
  }, [config, answers]);

  const download = useCallback(() => {
    if (!state.result) return;
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(new Blob([state.result.blob], { type: "application/pdf" }));
    a.download = state.result.fileName;
    a.click();
  }, [state.result]);

  return { state, generate, download };
}
