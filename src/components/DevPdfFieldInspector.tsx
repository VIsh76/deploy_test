import React, { useEffect, useState } from "react";
import { getPdfFormFieldNames } from "@/utils/fillpdf";

const DevPdfFieldInspector: React.FC<{ pdfPath?: string }> = ({ pdfPath = "/data/form.pdf" }) => {
  const [fields, setFields] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Only run in development to avoid calling in production
    if (process.env.NODE_ENV === "production") return;

    let mounted = true;
    setLoading(true);
    getPdfFormFieldNames(pdfPath)
      .then((names) => {
        if (!mounted) return;
        setFields(names);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error("DevPdfFieldInspector error:", err);
        setError(String(err));
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [pdfPath]);

  if (process.env.NODE_ENV === "production") return null;

  return (
    <section className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded text-sm">
      <strong>Dev: PDF field inspector</strong>
      <div className="mt-2">
        <div className="text-xs text-muted-foreground mb-2">
          Inspecting: <code>{pdfPath}</code>
        </div>
        {loading && <div>Loading PDF and extracting fields…</div>}
        {error && (
          <div className="text-red-600">
            Error fetching PDF: {error}
          </div>
        )}
        {fields && (
          <pre className="max-h-48 overflow-auto bg-white p-2 border rounded text-xs">
            {JSON.stringify(fields, null, 2)}
          </pre>
        )}
        {!loading && fields && fields.length === 0 && (
          <div className="text-muted-foreground">No AcroForm fields found in this PDF.</div>
        )}
      </div>
    </section>
  );
};

export default DevPdfFieldInspector;