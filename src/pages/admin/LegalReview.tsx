import { useState, useEffect, useMemo } from "react";
import {
  AlertTriangle, CheckCircle2, Clock, FileText,
  ChevronRight, Copy, Check, MessageSquare, Scale,
  RefreshCw, Flag, Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAllLegalLogiques } from "@/legal/logique/registry";
import type { LegalLogique } from "@/legal/logique/LegalLogique";
import { STALE_DAYS } from "@/legal/logique/LegalLogique";

/**
 * LEGAL REVIEW — ADMIN UI
 *
 * Route: /admin/legal-review
 * Auth:  none — internal tool, URL obscurity only
 *
 * Allows lawyers to:
 *   1. See all registered LegalLogique files and their review status
 *   2. Read the rule documentation for each file
 *   3. Generate a formatted comment block to paste into the .md file
 *   4. Generate a "mark as reviewed" block to update lastReviewedAt
 *
 * Comment workflow (client-side only — no server write)
 * ──────────────────────────────────────────────────────
 *   Lawyer types a comment → clicks "Generate comment block"
 *   → formatted <!-- COMMENT --> block appears
 *   → lawyer clicks "Copy" → pastes into the .md file
 *   → developer commits the change
 *
 * Doc file format expected
 * ─────────────────────────
 *   The .md files in src/legal/__docs__/ are fetched at runtime from
 *   /legal-docs/<filename>.md (served as static assets from public/).
 *   YAML frontmatter is parsed for metadata.
 *   <!-- COMMENT --> blocks are parsed and rendered as a thread.
 *
 * To serve the .md files as static assets, copy them to:
 *   public/legal-docs/LegalLogiqueDeposit.md
 *   public/legal-docs/LegalLogiqueHPAction.md
 *   public/legal-docs/REVIEW_LOG.md
 *
 * In production, a build step should copy src/legal/__docs__/ → public/legal-docs/.
 */

// ─── Markdown doc fetching & parsing ──────────────────────────────────────

interface ParsedDoc {
  frontmatter: Record<string, string>;
  body: string;
  comments: ParsedComment[];
}

interface ParsedComment {
  id: string;
  isoDate: string;
  author: string;
  role: string;
  text: string;
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  match[1].split("\n").forEach(line => {
    const [k, ...rest] = line.split(":");
    if (k && rest.length) meta[k.trim()] = rest.join(":").trim();
  });
  return { meta, body: match[2] };
}

function parseComments(body: string): ParsedComment[] {
  const regex = /<!-- COMMENT:(.*?):(.*?):(.*?) -->\n([\s\S]*?)\n<!-- \/COMMENT -->/g;
  const comments: ParsedComment[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(body)) !== null) {
    comments.push({
      id:      match[1] + match[2],
      isoDate: match[1],
      author:  match[2],
      role:    match[3],
      text:    match[4].trim(),
    });
  }
  return comments;
}

async function fetchDoc(templateId: string): Promise<ParsedDoc | null> {
  // Map templateId → filename
  const fileMap: Record<string, string> = {
    deposit_claim: "LegalLogiqueDeposit.md",
    hp_action:     "LegalLogiqueHPAction.md",
  };
  const filename = fileMap[templateId];
  if (!filename) return null;

  try {
    const res = await fetch(`/legal-docs/${filename}`);
    if (!res.ok) return null;
    const raw = await res.text();
    const { meta, body } = parseFrontmatter(raw);
    const comments = parseComments(body);
    return { frontmatter: meta, body, comments };
  } catch {
    return null;
  }
}

// ─── Status badge ──────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  approved:     { label: "Approved",     cls: "bg-success/10 text-success border-success/30",     icon: CheckCircle2 },
  needs_review: { label: "Needs review", cls: "bg-warning/10 text-warning border-warning/30",     icon: Clock },
  flagged:      { label: "Flagged",      cls: "bg-destructive/10 text-destructive border-destructive/30", icon: Flag },
} as const;

type StatusKey = keyof typeof STATUS_CONFIG;

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as StatusKey] ?? STATUS_CONFIG.needs_review;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${cfg.cls}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ─── Staleness badge ───────────────────────────────────────────────────────

function StalenessBadge({ logique }: { logique: LegalLogique<any, any> }) {
  if (logique.isStale) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning">
        <AlertTriangle className="w-3 h-3" />
        {logique.stalenessLabel} — overdue for review
      </span>
    );
  }
  return (
    <span className="text-xs text-muted-foreground">
      {logique.stalenessLabel}
    </span>
  );
}

// ─── Comment block generator ───────────────────────────────────────────────

function generateCommentBlock(author: string, role: string, text: string): string {
  const iso = new Date().toISOString();
  return `<!-- COMMENT:${iso}:${author}:${role} -->\n${text}\n<!-- /COMMENT -->`;
}

function generateReviewBlock(author: string): string {
  const today = new Date().toISOString().split("T")[0];
  return `lastReviewedAt: ${today}\nreviewedBy: ${author}\nstatus: approved`;
}

// ─── Copy button ───────────────────────────────────────────────────────────

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-muted"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied!" : label}
    </button>
  );
}

// ─── Doc viewer panel ──────────────────────────────────────────────────────

function DocViewer({ logique }: { logique: LegalLogique<any, any> }) {
  const [doc, setDoc] = useState<ParsedDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [docError, setDocError] = useState(false);

  // Comment form state
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("lawyer");
  const [commentText, setCommentText] = useState("");
  const [generatedComment, setGeneratedComment] = useState("");
  const [generatedReview, setGeneratedReview] = useState("");

  useEffect(() => {
    setLoading(true);
    setDoc(null);
    setDocError(false);
    setGeneratedComment("");
    setGeneratedReview("");
    fetchDoc(logique.templateId).then(d => {
      if (d) setDoc(d);
      else setDocError(true);
      setLoading(false);
    });
  }, [logique.templateId]);

  const status = doc?.frontmatter?.status ?? "needs_review";

  const handleGenerateComment = () => {
    if (!authorName.trim() || !commentText.trim()) return;
    setGeneratedComment(generateCommentBlock(authorName.trim(), authorRole, commentText.trim()));
  };

  const handleGenerateReview = () => {
    if (!authorName.trim()) return;
    setGeneratedReview(generateReviewBlock(authorName.trim()));
  };

  // Render markdown body without comments blocks for display
  const cleanBody = useMemo(() => {
    if (!doc) return "";
    return doc.body.replace(/<!-- COMMENT:.*?<!-- \/COMMENT -->/gs, "").trim();
  }, [doc]);

  return (
    <div className="flex-1 overflow-auto">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b border-border px-6 py-4 z-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Scale className="w-4 h-4 text-primary" />
              <h2 className="font-bold text-foreground">{logique.displayName}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <StalenessBadge logique={logique} />
              <span>·</span>
              <span>Reviewed by: {logique.reviewedBy}</span>
            </div>
          </div>
          <StatusBadge status={status} />
        </div>

        {/* Legal basis */}
        <div className="mt-3 flex flex-wrap gap-2">
          {logique.legalBasis.map(b => (
            <span key={b} className="text-xs font-medium bg-primary/8 text-primary-dark border border-primary/15 px-2 py-0.5 rounded-full">
              {b}
            </span>
          ))}
        </div>

        {logique.isStale && (
          <div className="mt-3 flex items-center gap-2 text-xs text-warning bg-warning/8 border border-warning/25 rounded-lg px-3 py-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            This document has not been reviewed in more than {STALE_DAYS} days. Please review and update <code>lastReviewedAt</code>.
          </div>
        )}
      </div>

      <div className="px-6 py-6 space-y-8">

        {/* Loading / error */}
        {loading && (
          <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-sm">Loading document…</span>
          </div>
        )}

        {docError && (
          <div className="info-block text-sm space-y-2">
            <p className="font-semibold text-foreground flex items-center gap-2">
              <Info className="w-4 h-4" />
              Document not yet available as a static file
            </p>
            <p className="text-muted-foreground">
              To make the doc viewable here, copy{" "}
              <code className="bg-muted px-1 rounded text-xs">
                src/legal/__docs__/LegalLogique{logique.templateId === "deposit_claim" ? "Deposit" : "HPAction"}.md
              </code>{" "}
              to{" "}
              <code className="bg-muted px-1 rounded text-xs">
                public/legal-docs/
              </code>
              . You can still generate and copy comment blocks below.
            </p>
          </div>
        )}

        {/* Doc body — rendered as preformatted text for simplicity */}
        {doc && cleanBody && (
          <div className="prose prose-sm max-w-none">
            <pre className="whitespace-pre-wrap font-sans text-sm text-foreground leading-relaxed bg-transparent p-0 m-0">
              {cleanBody}
            </pre>
          </div>
        )}

        {/* Existing comments */}
        {doc && doc.comments.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
              <MessageSquare className="w-3.5 h-3.5 inline mr-1.5" />
              Comments ({doc.comments.length})
            </h3>
            <div className="space-y-3">
              {doc.comments.map(comment => (
                <div key={comment.id} className="flat-card space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{comment.author}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                      {comment.role}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(comment.isoDate).toLocaleDateString("en-US", {
                        year: "numeric", month: "short", day: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{comment.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Add comment form ─────────────────────────────────────────── */}
        <div className="space-y-4 border-t border-border pt-6">
          <h3 className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
            Add a comment
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Your name *
              </label>
              <input
                type="text"
                value={authorName}
                onChange={e => setAuthorName(e.target.value)}
                placeholder="Jane Smith"
                className="w-full text-sm py-2 px-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Role
              </label>
              <select
                value={authorRole}
                onChange={e => setAuthorRole(e.target.value)}
                className="w-full text-sm py-2 px-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:border-primary transition-colors"
              >
                <option value="lawyer">Lawyer</option>
                <option value="paralegal">Paralegal</option>
                <option value="developer">Developer</option>
                <option value="reviewer">Reviewer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Comment *
            </label>
            <textarea
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              placeholder="e.g. The 14-day rule wording is correct per GOL § 7-108(1-a). The one-month cap question needs clarification — see my note on open question #2."
              rows={4}
              className="w-full text-sm py-2 px-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:border-primary transition-colors resize-none"
            />
          </div>

          <Button
            onClick={handleGenerateComment}
            disabled={!authorName.trim() || !commentText.trim()}
            size="sm"
            variant="outline"
            className="gap-2"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Generate comment block
          </Button>

          {generatedComment && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground">
                  Copy this block and paste it at the bottom of the .md file
                </p>
                <CopyButton text={generatedComment} label="Copy block" />
              </div>
              <pre className="text-xs bg-zinc-950 text-zinc-200 rounded-xl p-4 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {generatedComment}
              </pre>
            </div>
          )}
        </div>

        {/* ── Mark as reviewed ─────────────────────────────────────────── */}
        <div className="space-y-4 border-t border-border pt-6">
          <h3 className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
            Mark as reviewed
          </h3>
          <p className="text-sm text-muted-foreground">
            After completing your review, generate the frontmatter block below
            and paste it into the YAML section at the top of the .md file,
            replacing the existing <code>lastReviewedAt</code>, <code>reviewedBy</code>,
            and <code>status</code> lines.
          </p>

          <Button
            onClick={handleGenerateReview}
            disabled={!authorName.trim()}
            size="sm"
            variant="cta"
            className="gap-2"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Generate "mark as reviewed" block
          </Button>

          {generatedReview && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground">
                  Paste into the YAML frontmatter (between the --- lines)
                </p>
                <CopyButton text={generatedReview} label="Copy block" />
              </div>
              <pre className="text-xs bg-zinc-950 text-zinc-200 rounded-xl p-4 overflow-x-auto leading-relaxed">
                {generatedReview}
              </pre>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────

export default function LegalReview() {
  const logiques = getAllLegalLogiques();
  const [selected, setSelected] = useState<LegalLogique<any, any>>(logiques[0]);

  const staleCount = logiques.filter(l => l.isStale).length;

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* Page header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Scale className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="font-black text-foreground tracking-tight">Legal Review</h1>
              <p className="text-xs text-muted-foreground">
                {logiques.length} rule file{logiques.length !== 1 ? "s" : ""}
                {staleCount > 0 && (
                  <span className="text-warning ml-2">
                    · {staleCount} overdue for review
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground/60 bg-muted px-2 py-1 rounded-lg">
              /admin/legal-review
            </span>
          </div>
        </div>
      </header>

      {/* Two-panel layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left sidebar ─────────────────────────────────────────── */}
        <aside className="w-72 border-r border-border bg-card/50 flex flex-col overflow-auto shrink-0">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
              Rule files
            </p>
          </div>

          <nav className="p-2 space-y-1">
            {logiques.map(logique => {
              const isActive = selected?.templateId === logique.templateId;
              return (
                <button
                  key={logique.templateId}
                  onClick={() => setSelected(logique)}
                  className={`w-full text-left px-3 py-3 rounded-xl transition-colors ${
                    isActive
                      ? "bg-primary/8 border border-primary/20"
                      : "hover:bg-muted border border-transparent"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <FileText className={`w-4 h-4 shrink-0 mt-0.5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold truncate ${isActive ? "text-primary-dark" : "text-foreground"}`}>
                          {logique.displayName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {logique.templateId}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className={`w-3.5 h-3.5 shrink-0 mt-0.5 transition-colors ${isActive ? "text-primary" : "text-muted-foreground/30"}`} />
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    {logique.isStale ? (
                      <span className="text-xs font-semibold text-warning flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Stale
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {logique.stalenessLabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Review log link */}
          <div className="mt-auto p-4 border-t border-border">
            <a
              href="/legal-docs/REVIEW_LOG.md"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              View REVIEW_LOG.md
            </a>
          </div>
        </aside>

        {/* ── Main content ─────────────────────────────────────────── */}
        {selected ? (
          <DocViewer logique={selected} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <p className="text-sm">Select a rule file from the sidebar</p>
          </div>
        )}
      </div>
    </div>
  );
}
