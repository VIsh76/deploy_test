import { useRef, useState, useCallback } from "react";
import { Upload, X, FileText, Image, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuestionField, UploadedFile } from "../types";

/**
 * QUESTION TYPE: File Upload
 *
 * Single-file upload rendered as a drag-and-drop zone with a click-to-browse
 * fallback. Converts the file to a base64 dataUrl immediately on selection so
 * it survives localStorage auto-save and can later be passed to pdf-lib or
 * the Anthropic API.
 *
 * States
 * ──────
 *   empty     → Dashed drop zone with upload icon + instruction text
 *   dragging  → Drop zone highlighted in primary colour
 *   loading   → Spinner while FileReader converts to base64
 *   filled    → File chip: icon, name, size, Replace + Remove buttons
 *   error     → Inline error message (size exceeded, wrong type, read fail)
 *
 * Props
 * ─────
 *   field      QuestionField — carries questionText (used as label in PDF),
 *              accept (MIME filter), maxSizeMb (soft limit, default 10)
 *   value      UploadedFile | null | undefined
 *   onChange   (value: UploadedFile | null) => void
 *              Pass null to clear the field.
 *   error      Optional validation error string from the step validator
 *
 * PDF behaviour
 * ─────────────
 *   At PDF generation time (usePDFGeneration.ts) the dataUrl is used to
 *   append the file as an extra page:
 *     - PDF  → merged page-by-page after the filled form
 *     - Image → drawn on a new page with field.questionText as a heading
 *
 * Accessibility
 * ─────────────
 *   The hidden <input type="file"> is the actual interactive control.
 *   The visible drop zone has role="button" + tabIndex + keyboard handler
 *   so keyboard users can activate it with Enter/Space.
 */

const DEFAULT_MAX_MB = 10;

/** Convert bytes to a human-readable string: "2.3 MB", "450 KB" */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** True if the MIME type is an image we can show a thumbnail for */
function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith("image/");
}

interface Props {
  field: QuestionField;
  value: UploadedFile | null | undefined;
  onChange: (value: UploadedFile | null) => void;
  error?: string;
}

const QuestionFileUpload = ({ field, value, onChange, error }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const maxBytes = (field.maxSizeMb ?? DEFAULT_MAX_MB) * 1024 * 1024;

  // ── File processing ──────────────────────────────────────────────────────

  const processFile = useCallback(
    (file: File) => {
      setLocalError(null);

      // Size check
      if (file.size > maxBytes) {
        setLocalError(
          `File is too large (${formatBytes(file.size)}). Maximum allowed size is ${field.maxSizeMb ?? DEFAULT_MAX_MB} MB.`
        );
        return;
      }

      setLoading(true);

      const reader = new FileReader();

      reader.onload = () => {
        const dataUrl = reader.result as string;
        const uploaded: UploadedFile = {
          label: field.questionText,
          fileName: file.name,
          dataUrl,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
        };
        onChange(uploaded);
        setLoading(false);
      };

      reader.onerror = () => {
        setLocalError("Could not read the file. Please try again.");
        setLoading(false);
      };

      reader.readAsDataURL(file);
    },
    [field.questionText, field.maxSizeMb, maxBytes, onChange]
  );

  // ── Event handlers ───────────────────────────────────────────────────────

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset input so the same file can be re-selected after removal
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  const handleRemove = () => {
    onChange(null);
    setLocalError(null);
  };

  const displayError = localError || error;

  // ── Render: filled state ─────────────────────────────────────────────────

  if (value) {
    const isImage = isImageMime(value.mimeType);

    return (
      <div className="space-y-2">
        <div
          className={cn(
            "flex items-start gap-3 p-4 rounded-xl border-2 bg-success/5",
            displayError ? "border-destructive" : "border-success/40"
          )}
        >
          {/* Thumbnail or icon */}
          <div className="w-12 h-12 rounded-lg border border-border bg-background flex items-center justify-center shrink-0 overflow-hidden">
            {isImage ? (
              <img
                src={value.dataUrl}
                alt={value.fileName}
                className="w-full h-full object-cover"
              />
            ) : (
              <FileText className="w-5 h-5 text-muted-foreground" />
            )}
          </div>

          {/* File info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              <span className="text-xs font-semibold text-success">Uploaded</span>
            </div>
            <p className="text-sm font-semibold text-foreground truncate">
              {value.fileName}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatBytes(value.sizeBytes)}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-muted"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remove file"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Hidden input for Replace */}
        <input
          ref={inputRef}
          type="file"
          accept={field.accept}
          onChange={handleInputChange}
          className="hidden"
          aria-hidden
        />

        {displayError && (
          <p className="text-sm text-destructive flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
            {displayError}
          </p>
        )}
      </div>
    );
  }

  // ── Render: empty / dragging / loading state ─────────────────────────────

  return (
    <div className="space-y-2">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Upload file for: ${field.questionText}`}
        onClick={() => !loading && inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "relative flex flex-col items-center justify-center gap-3",
          "w-full min-h-[140px] rounded-xl border-2 border-dashed transition-all duration-150",
          "cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20",
          loading && "pointer-events-none opacity-70",
          dragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : displayError
            ? "border-destructive bg-destructive/5"
            : "border-border bg-card hover:border-primary/50 hover:bg-primary/3"
        )}
      >
        {loading ? (
          /* Loading spinner */
          <div className="flex flex-col items-center gap-2">
            <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p className="text-xs text-muted-foreground">Reading file…</p>
          </div>
        ) : (
          <>
            {/* Upload icon */}
            <div
              className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                dragging ? "bg-primary/15" : "bg-muted"
              )}
            >
              {dragging ? (
                <Image className="w-5 h-5 text-primary" />
              ) : (
                <Upload className="w-5 h-5 text-muted-foreground" />
              )}
            </div>

            {/* Instructions */}
            <div className="text-center px-4">
              <p className="text-sm font-semibold text-foreground">
                {dragging ? "Drop to upload" : "Drag & drop or click to browse"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {field.accept
                  ? field.accept
                      .replace("application/pdf", "PDF")
                      .replace("image/*", "images")
                  : "Any file"}{" "}
                · Max {field.maxSizeMb ?? DEFAULT_MAX_MB} MB
              </p>
            </div>
          </>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept={field.accept}
        onChange={handleInputChange}
        className="hidden"
        aria-hidden
      />

      {/* Error message */}
      {displayError && (
        <p className="text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {displayError}
        </p>
      )}
    </div>
  );
};

export default QuestionFileUpload;
