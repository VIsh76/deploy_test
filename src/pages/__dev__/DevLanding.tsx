import { useState } from "react";
import { Routes, Route,  Link } from "react-router-dom";
import {
  FlaskConical, ExternalLink, ChevronRight, Layers,
  FileText, Home, ClipboardList, Info, Bug, Zap,
  CheckCircle2, AlertTriangle, Terminal, Eye
} from "lucide-react";

/**
 * DEV LANDING PAGE — Debug & Testing Hub
 * Drop the route in App.tsx: <Route path="/dev" element={<DevLanding />} />
 * Remove entirely before production.
 */

// ─── Route registry ───────────────────────────────────────────────────────────

import HPActionTest from "./questionnaires/HPAction";
import DepositTest from "./questionnaires/Deposit";
import NYCTest from "./questionnaires/NYCCourtTest.tsx";
import AnswersReviewPage from "@/components/pdf/AnswersReviewPage";

//const form = pdfDoc.getForm();
// console.log(form.getFields().map(f => f.getName()));


export default function DevLanding() {
  return (
    <Routes>
      <Route path="/" element={<DevHub />} />  {/* the hub grid you already have */}
      <Route path="questionnaires/hp-action" element={<HPActionTest />} />
      <Route path="questionnaires/deposit" element={<DepositTest />} />
      <Route path="questionnaires/nyc_court" element={<NYCTest />} />
      <Route path="questionnaires/answers-review" element={<AnswersReviewPage />} />
    </Routes>
  );
}


const ROUTES = [
  {
    category: "Pages",
    icon: Layers,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    items: [
      { label: "Index (Home)",    path: "/",          desc: "Landing page / marketing", status: "live" },
      { label: "Start",           path: "/start",     desc: "Claim type selector",       status: "live" },
      { label: "Intake",          path: "/intake",    desc: "Security deposit wizard",   status: "live" },
      { label: "HP Action",       path: "/hp-action", desc: "CIV-LT-61 wizard",          status: "live" },
      { label: "NYC Court",       path: "/nyc_court", desc: "NYC pdf filling",          status: "live" },
    ],
  },
  {
    category: "New Components",
    icon: FlaskConical,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    items: [
      { label: "Questionnaire — Security Deposit", path: "questionnaires/deposit", desc: "Template-driven engine", status: "new" },
      { label: "Questionnaire — HP Action",        path: "questionnaires/hp-action",        desc: "Template-driven engine", status: "new" },
      { label: "Questionnaire — NYC court",        path: "questionnaires/nyc_court",        desc: "Template-driven engine", status: "new" },
      { label: "Questionnaire — Review",        path: "questionnaires/answers-review",        desc: "Template-driven engine", status: "new" },
    ],
  },
  {
    category: "Planned (not built yet)",
    icon: Eye,
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    items: [
      { label: "Claim Setup",        path: "#", desc: "Category 1",  status: "todo" },
      { label: "Parties",            path: "#", desc: "Category 2",  status: "todo" },
      { label: "Fact Builder",       path: "#", desc: "Category 3",  status: "todo" },
      { label: "Evidence Upload",    path: "#", desc: "Category 4",  status: "todo" },
      { label: "Damages Builder",    path: "#", desc: "Category 5",  status: "todo" },
      { label: "Readiness Dashboard",path: "#", desc: "Category 6",  status: "todo" },
      { label: "Review & Generate",  path: "#", desc: "Category 7",  status: "todo" },
      { label: "Outputs / PDF",      path: "#", desc: "Category 8",  status: "todo" },
      { label: "Post-Filing",        path: "#", desc: "Category 9",  status: "todo" },
      { label: "Claim Dashboard",    path: "#", desc: "Category 10", status: "todo" },
    ],
  },
];

const STATUS_CONFIG = {
  live:  { label: "Live",    dot: "bg-blue-400",   text: "text-blue-400" },
  new:   { label: "New",     dot: "bg-emerald-400", text: "text-emerald-400" },
  todo:  { label: "Todo",    dot: "bg-amber-400",   text: "text-amber-400" },
  wip:   { label: "WIP",     dot: "bg-orange-400",  text: "text-orange-400" },
};

// ─── LocalStorage inspector ───────────────────────────────────────────────────

const STORAGE_KEYS = [
  { key: "recourse_intake_draft",    label: "Security deposit draft" },
  { key: "recourse_hp_action_draft", label: "HP Action draft" },
  { key: "recourse_nyc_draft", label: "NYC court" },
];

function StorageInspector() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const clear = (key: string) => {
    localStorage.removeItem(key);
    setExpanded(null);
    // force re-render
    window.dispatchEvent(new Event("storage"));
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
        <Terminal className="w-4 h-4 text-zinc-400" />
        <span className="text-sm font-mono font-semibold text-zinc-300">localStorage</span>
      </div>
      <div className="divide-y divide-white/5">
        {STORAGE_KEYS.map(({ key, label }) => {
          const raw = localStorage.getItem(key);
          const exists = raw !== null;
          const isOpen = expanded === key;

          let parsed: any = null;
          try { if (raw) parsed = JSON.parse(raw); } catch {}

          return (
            <div key={key} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${exists ? "bg-emerald-400" : "bg-zinc-600"}`} />
                  <span className="text-sm text-zinc-300 font-mono truncate">{key}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {exists && (
                    <>
                      <button
                        onClick={() => setExpanded(isOpen ? null : key)}
                        className="text-xs text-zinc-400 hover:text-white transition-colors px-2 py-0.5 rounded border border-white/10 hover:border-white/20"
                      >
                        {isOpen ? "hide" : "inspect"}
                      </button>
                      <button
                        onClick={() => clear(key)}
                        className="text-xs text-red-400 hover:text-red-300 transition-colors px-2 py-0.5 rounded border border-red-500/20 hover:border-red-500/40"
                      >
                        clear
                      </button>
                    </>
                  )}
                  {!exists && (
                    <span className="text-xs text-zinc-600 font-mono">empty</span>
                  )}
                </div>
              </div>
              {isOpen && parsed && (
                <pre className="mt-3 text-xs text-emerald-300 bg-black/30 rounded-lg p-3 overflow-auto max-h-48 font-mono leading-relaxed">
                  {JSON.stringify(parsed, null, 2)}
                </pre>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tips panel ───────────────────────────────────────────────────────────────

const TIPS = [
  {
    icon: Zap,
    color: "text-yellow-400",
    title: "React Query DevTools",
    body: "Add @tanstack/react-query-devtools to see all queries. Already in your stack.",
  },
  {
    icon: Bug,
    color: "text-pink-400",
    title: "Vite HMR",
    body: "Edit any component and see changes instantly without losing form state.",
  },
  {
    icon: Terminal,
    color: "text-blue-400",
    title: "Draft persistence",
    body: "All forms auto-save to localStorage. Use the inspector below to peek or reset.",
  },
  {
    icon: CheckCircle2,
    color: "text-emerald-400",
    title: "Better long-term: Storybook",
    body: "Isolates every component with fake data. Worth adding before components multiply.",
  },
  {
    icon: AlertTriangle,
    color: "text-amber-400",
    title: "Remove this page before prod",
    body: "Gate it with import.meta.env.DEV or just delete the route from App.tsx.",
  },
];

// ─── Main component ───────────────────────────────────────────────────────────

export function DevHub() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white font-mono">
      {/* Noise texture overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      <div className="relative max-w-3xl mx-auto px-6 py-12 space-y-10">

        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500/20 border border-emerald-500/30 rounded-lg flex items-center justify-center">
              <FlaskConical className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xs font-semibold tracking-widest text-emerald-400 uppercase">
              dev only — remove before ship
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Dev Hub
          </h1>
          <p className="text-sm text-zinc-400">
            All pages and components in one place. Use this to navigate and test.
          </p>
        </div>

        {/* Route sections */}
        {ROUTES.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.category} className="space-y-3">
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${section.color}`} />
                <h2 className="text-xs font-bold tracking-widest uppercase text-zinc-400">
                  {section.category}
                </h2>
              </div>

              <div className="grid gap-2">
                {section.items.map((item) => {
                  const cfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG];
                  const isTodo = item.status === "todo";

                  const inner = (
                    <div
                      className={`
                        flex items-center justify-between gap-4 px-4 py-3
                        rounded-xl border transition-all duration-150
                        ${isTodo
                          ? "border-white/5 bg-white/[0.02] opacity-50 cursor-not-allowed"
                          : `${section.bg} hover:brightness-125 cursor-pointer`
                        }
                      `}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{item.label}</p>
                          <p className="text-xs text-zinc-500 truncate">{item.desc}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${cfg.text}`}>
                          {cfg.label}
                        </span>
                        {!isTodo && <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />}
                      </div>
                    </div>
                  );

                  if (isTodo) return <div key={item.path + item.label}>{inner}</div>;

                  return (
                    <Link key={item.path} to={item.path}>
                      {inner}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* localStorage inspector */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-zinc-400" />
            <h2 className="text-xs font-bold tracking-widest uppercase text-zinc-400">
              Draft State Inspector
            </h2>
          </div>
          <StorageInspector />
        </div>

        {/* Tips */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-zinc-400" />
            <h2 className="text-xs font-bold tracking-widest uppercase text-zinc-400">
              Testing Tips
            </h2>
          </div>
          <div className="grid gap-2">
            {TIPS.map((tip) => {
              const Icon = tip.icon;
              return (
                <div
                  key={tip.title}
                  className="flex gap-3 px-4 py-3 rounded-xl border border-white/5 bg-white/[0.02]"
                >
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tip.color}`} />
                  <div>
                    <p className="text-sm font-semibold text-zinc-200">{tip.title}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{tip.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/5 flex items-center justify-between">
          <span className="text-xs text-zinc-600">
            {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
          </span>
          <Link to="/" className="text-xs text-zinc-500 hover:text-white transition-colors flex items-center gap-1">
            <Home className="w-3 h-3" />
            Back to app
          </Link>
        </div>
      </div>
    </div>
  );
}
