import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";

/**
 * Hero Section
 *
 * Key UX decisions:
 * - Headline focuses on outcome ("claim your deposit") not process
 * - Subheadline addresses fear (mistakes, confusion) with reassurance
 * - Trust pills visible immediately to build credibility
 * - TWO primary CTAs:
 *     1. "Evaluate my claim" → /evaluate (short triage, then auto-routes to intake if eligible)
 *     2. "Start my claim"   → /intake/hp-action (skip evaluation, go direct)
 * - "How it works" anchor for skeptical users
 * - Disclaimer visible but not distracting
 */
export const Hero = () => {
  return (
    <section className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 items-start">
      {/* Main hero content */}
      <div className="animate-fade-in">
        <h1 className="text-hero text-foreground mb-3">
          Get your housing rights back —<br className="hidden sm:block" />
          the right way
        </h1>

        <p className="text-lg text-muted-foreground leading-relaxed mb-4 max-w-2xl">
          Recourse guides NYC tenants through Housing Court step by step.
          Answer simple questions, get court-ready documents, and file with confidence.
        </p>

        {/* Trust signals */}
        <div className="flex flex-wrap gap-2.5 mb-5" aria-label="Trust and safety cues">
          <span className="trust-pill">
            <span className="trust-pill-dot" />
            NYC housing-focused
          </span>
          <span className="trust-pill">
            <span className="trust-pill-dot" />
            ~10–15 min guided intake
          </span>
          <span className="trust-pill">
            <span className="trust-pill-dot" />
            Save & resume anytime
          </span>
        </div>

        {/* Value bullets */}
        <ul className="space-y-2.5 mb-7 text-muted-foreground">
          <li className="flex gap-2.5 items-start">
            <span className="w-2.5 h-2.5 rounded-full bg-primary/25 mt-2 shrink-0" />
            <span><strong className="text-foreground">Evaluate your case</strong> — know if you qualify before you spend time filing</span>
          </li>
          <li className="flex gap-2.5 items-start">
            <span className="w-2.5 h-2.5 rounded-full bg-primary/25 mt-2 shrink-0" />
            <span><strong className="text-foreground">Get an evidence checklist</strong> — so you don't miss key documents</span>
          </li>
          <li className="flex gap-2.5 items-start">
            <span className="w-2.5 h-2.5 rounded-full bg-primary/25 mt-2 shrink-0" />
            <span><strong className="text-foreground">Download court-ready forms</strong> — organized and ready to file</span>
          </li>
        </ul>

        {/* ── Dual CTAs ───────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">

          {/* Primary: Evaluate */}
          <Button variant="cta" size="lg" asChild>
            <Link to="/evaluate">
              <Search className="w-4 h-4" />
              Evaluate my claim
            </Link>
          </Button>

          {/* Secondary: Skip straight to intake */}
          <Button variant="ctaSecondary" size="lg" asChild>
            <Link to="/intake/hp-action">
              Start my claim
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>

          {/* Tertiary: how it works anchor */}
          <Button variant="ghost" size="lg" asChild className="text-muted-foreground sm:ml-auto">
            <a href="#how">How it works</a>
          </Button>
        </div>

        {/* Evaluate explainer — small, below CTAs */}
        <p className="text-xs text-muted-foreground leading-relaxed mb-4 max-w-md">
          <strong className="text-foreground">Not sure if you qualify?</strong>{" "}
          "Evaluate my claim" takes 2 minutes and tells you exactly where you stand —
          then takes you straight to the intake form if you're eligible.
        </p>

        {/* Legal disclaimer */}
        <p className="text-xs text-muted-foreground/70 max-w-xl leading-relaxed">
          Recourse is not a law firm and does not provide legal advice.
          We provide general information, document preparation support, and procedural guidance.
          You make the final decisions.
        </p>
      </div>

      {/* Side confidence card */}
      <aside
        className="premium-card sticky top-5 animate-fade-in hidden lg:block"
        style={{ animationDelay: "0.1s" }}
        aria-label="What you'll get"
      >
        <h3 className="font-black text-[15px] mb-2 tracking-tight">What you'll get</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          A guided intake, a tailored checklist, and a filing-ready packet for your NYC housing claim.
        </p>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <MetricCard label="2 min"  value="Case evaluation" />
          <MetricCard label="10 min" value="Full intake form" />
          <MetricCard label="Free"   value="Filing at courthouse" />
          <MetricCard label="Auto-save" value="Continue anytime" />
        </div>

        {/* Mini CTA inside card */}
        <Button variant="cta" size="sm" className="w-full" asChild>
          <Link to="/evaluate">
            <Search className="w-3.5 h-3.5" />
            Evaluate my claim
          </Link>
        </Button>
      </aside>
    </section>
  );
};

const MetricCard = ({ label, value }: { label: string; value: string }) => (
  <div className="border border-border rounded-xl p-3 bg-card/70">
    <div className="font-black text-base tracking-tight">{label}</div>
    <div className="text-xs text-muted-foreground mt-1 leading-snug">{value}</div>
  </div>
);