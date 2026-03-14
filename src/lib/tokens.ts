/**
 * DESIGN TOKENS — TypeScript layer
 *
 * These constants solve one specific problem: config objects in .tsx files
 * that need color information (e.g. DevLanding route cards, badge maps).
 *
 * Without this file you'd write:
 *   color: "text-amber-400",   bg: "bg-amber-500/10 border-amber-500/20"
 *
 * With this file you write:
 *   ...STATUS.todo
 *   ...CATEGORY.evidence
 *
 * Rules:
 *   — Only Tailwind class strings go here (no raw hex/hsl values).
 *   — All class names must be resolvable from tailwind.config.ts + index.css.
 *   — Never import this in component render paths — only in static config arrays.
 */

// ─── Status badges ────────────────────────────────────────────────────────────
// Used in DevLanding, changelog, and future admin views.

export const STATUS = {
  live: {
    label: "Live",
    dot:   "bg-status-live",
    text:  "text-status-live",
    card:  "border-status-live/20 bg-status-live/5",
  },
  new: {
    label: "New",
    dot:   "bg-status-new",
    text:  "text-status-new",
    card:  "border-status-new/20 bg-status-new/5",
  },
  wip: {
    label: "WIP",
    dot:   "bg-status-wip",
    text:  "text-status-wip",
    card:  "border-status-wip/20 bg-status-wip/5",
  },
  todo: {
    label: "Todo",
    dot:   "bg-status-todo",
    text:  "text-status-todo",
    card:  "border-white/5 bg-white/[0.02]",
  },
  deprecated: {
    label: "Deprecated",
    dot:   "bg-status-deprecated",
    text:  "text-status-deprecated",
    card:  "border-white/5 bg-white/[0.02]",
  },
} as const;

export type StatusKey = keyof typeof STATUS;

// ─── Category colors ──────────────────────────────────────────────────────────
// One entry per UX category (the 10 claim workflow sections).
// Used in navigation, breadcrumbs, and section headers.

export const CATEGORY = {
  claim: {
    label: "Claim Setup",
    text:  "text-category-claim",
    bg:    "bg-category-claim/10",
    border:"border-category-claim/20",
    icon:  "FileText",
  },
  parties: {
    label: "Parties",
    text:  "text-category-parties",
    bg:    "bg-category-parties/10",
    border:"border-category-parties/20",
    icon:  "Users",
  },
  facts: {
    label: "Fact Builder",
    text:  "text-category-facts",
    bg:    "bg-category-facts/10",
    border:"border-category-facts/20",
    icon:  "Calendar",
  },
  evidence: {
    label: "Evidence",
    text:  "text-category-evidence",
    bg:    "bg-category-evidence/10",
    border:"border-category-evidence/20",
    icon:  "Paperclip",
  },
  damages: {
    label: "Damages",
    text:  "text-category-damages",
    bg:    "bg-category-damages/10",
    border:"border-category-damages/20",
    icon:  "DollarSign",
  },
  readiness: {
    label: "Readiness",
    text:  "text-category-readiness",
    bg:    "bg-category-readiness/10",
    border:"border-category-readiness/20",
    icon:  "BarChart2",
  },
  review: {
    label: "Review",
    text:  "text-category-review",
    bg:    "bg-category-review/10",
    border:"border-category-review/20",
    icon:  "ClipboardCheck",
  },
  outputs: {
    label: "Outputs",
    text:  "text-category-outputs",
    bg:    "bg-category-outputs/10",
    border:"border-category-outputs/20",
    icon:  "Download",
  },
  postfiling: {
    label: "Post-Filing",
    text:  "text-category-postfiling",
    bg:    "bg-category-postfiling/10",
    border:"border-category-postfiling/20",
    icon:  "Flag",
  },
  dashboard: {
    label: "Dashboard",
    text:  "text-category-dashboard",
    bg:    "bg-category-dashboard/10",
    border:"border-category-dashboard/20",
    icon:  "LayoutDashboard",
  },
} as const;

export type CategoryKey = keyof typeof CATEGORY;

// ─── Feedback / alert variants ────────────────────────────────────────────────
// Used in alert blocks, toasts, and inline messages.

export const FEEDBACK = {
  info: {
    block:  "info-block",
    text:   "text-info",
    icon:   "text-info",
  },
  warning: {
    block:  "warning-block",
    text:   "text-warning",
    icon:   "text-warning",
  },
  success: {
    block:  "success-block",
    text:   "text-success",
    icon:   "text-success",
  },
  error: {
    block:  "rounded-xl p-4 border border-destructive/30 bg-destructive/5",
    text:   "text-destructive",
    icon:   "text-destructive",
  },
} as const;

export type FeedbackKey = keyof typeof FEEDBACK;

// ─── Borough labels (NYC-specific) ────────────────────────────────────────────
// Centralised here because they appear in forms, review screens, and PDFs.

export const BOROUGH_LABELS: Record<string, string> = {
  manhattan:    "Manhattan",
  brooklyn:     "Brooklyn",
  bronx:        "Bronx",
  queens:       "Queens",
  staten_island:"Staten Island",
};

// ─── Time slot labels (HP Action inspection times) ────────────────────────────

export const TIME_SLOT_LABELS: Record<string, string> = {
  weekday_9_1:  "Weekday 9 AM - 1 PM",
  weekday_12_5: "Weekday 12 PM - 5 PM",
  weekday_4_9:  "Weekday 4 PM - 9 PM",
  weekend_9_5:  "Weekend 9 AM - 5 PM",
};
