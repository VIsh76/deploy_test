import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Trash2, RefreshCw, Trash, ChevronDown, ChevronUp, Database } from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAllEntries(): { key: string; raw: string }[] {
  const entries: { key: string; raw: string }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key !== null) {
      entries.push({ key, raw: localStorage.getItem(key) ?? "" });
    }
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

function prettySize(raw: string): string {
  const bytes = new TextEncoder().encode(raw).length;
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function tryPrettyPrint(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

// ─── Single key row ───────────────────────────────────────────────────────────

function KeyRow({ entry, onDelete, onRefresh }: {
  entry:     { key: string; raw: string };
  onDelete:  (key: string) => void;
  onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const handleDelete = () => {
    localStorage.removeItem(entry.key);
    onDelete(entry.key);
  };

  return (
    <div className="border border-white/10 rounded-xl overflow-hidden">
      {/* Row header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white/5">
        <button
          onClick={() => setExpanded(e => !e)}
          className="flex items-center gap-2 flex-1 min-w-0 text-left"
        >
          {expanded
            ? <ChevronUp   className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            : <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          }
          <span className="text-sm font-mono text-zinc-200 truncate">{entry.key}</span>
        </button>

        <span className="text-xs font-mono text-zinc-500 shrink-0">
          {prettySize(entry.raw)}
        </span>

        <button
          onClick={handleDelete}
          className="shrink-0 p-1.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
          title="Delete key"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Expanded value */}
      {expanded && (
        <pre className="px-4 py-3 text-xs font-mono text-emerald-300 bg-black/30 overflow-auto max-h-64 leading-relaxed whitespace-pre-wrap break-all">
          {tryPrettyPrint(entry.raw)}
        </pre>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function StorageManager() {
  const [entries, setEntries] = useState(() => getAllEntries());

  const refresh = useCallback(() => {
    setEntries(getAllEntries());
  }, []);

  const handleDelete = useCallback((key: string) => {
    setEntries(prev => prev.filter(e => e.key !== key));
  }, []);

  const clearAll = () => {
    localStorage.clear();
    setEntries([]);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-mono">
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-8">

        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dev"
              className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Dev Hub
            </Link>
            <span className="text-zinc-700">/</span>
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-semibold text-white">localStorage</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={refresh}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/20 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              onClick={clearAll}
              disabled={entries.length === 0}
              className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg border border-red-500/20 hover:border-red-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Trash className="w-3.5 h-3.5" />
              Clear all
            </button>
          </div>
        </div>

        {/* Count */}
        <p className="text-xs text-zinc-500">
          {entries.length === 0
            ? "localStorage is empty."
            : `${entries.length} key${entries.length !== 1 ? "s" : ""} — click a row to inspect, trash to delete.`
          }
        </p>

        {/* Keys */}
        <div className="space-y-2">
          {entries.map(entry => (
            <KeyRow
              key={entry.key}
              entry={entry}
              onDelete={handleDelete}
              onRefresh={refresh}
            />
          ))}
        </div>

      </div>
    </div>
  );
}
