import { useNavigate } from "react-router-dom";
import {
  CheckCircle2, AlertTriangle, ArrowRight,
  Zap, ListChecks, ExternalLink, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HPActionEvaluation, CaseStrength } from "@/hooks/useCaseEvaluation";

/**
 * CaseEvaluationResult
 *
 * Renders the HP Action evaluation result:
 *   - Headline + strength badge
 *   - Reasons (why they qualify)
 *   - Urgent flags (lead paint, heat, etc.)
 *   - Warnings (things to address)
 *   - Next steps list
 *   - CTA to start the HP Action intake
 */

interface Props {
  result:      HPActionEvaluation;
  onStartOver: () => void;
}

// ── Strength config ───────────────────────────────────────────────────────────

const STRENGTH_CONFIG: Record<CaseStrength, { label: string; badgeClass: string; ringClass: string }> = {
  strong:     { label: "Strong case",    badgeClass: "bg-success/10  text-success  border-success/30",   ringClass: "ring-success/20" },
  moderate:   { label: "Likely qualifies", badgeClass: "bg-primary/10  text-primary  border-primary/20", ringClass: "ring-primary/20" },
  weak:       { label: "Possible case",  badgeClass: "bg-warning/10  text-warning  border-warning/30",  ringClass: "ring-warning/20" },
  ineligible: { label: "Does not qualify", badgeClass: "bg-muted text-muted-foreground border-border",   ringClass: "ring-border" },
};

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-3">
      {children}
    </h2>
  );
}

function NextStepItem({ step }: { step: HPActionEvaluation["nextSteps"][number] }) {
  return (
    <div className="flex gap-4">
      <div className="w-7 h-7 bg-primary text-primary-foreground rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
        {step.step}
      </div>
      <div className="flex-1 pb-4">
        <p className="font-semibold text-foreground text-sm">{step.title}</p>
        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{step.description}</p>
        {step.link && (
          <a
            href={step.link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary font-semibold mt-1.5 hover:underline"
          >
            {step.link.label}
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function CaseEvaluationResult({ result, onStartOver }: Props) {
  const navigate = useNavigate();
  const cfg = STRENGTH_CONFIG[result.strength];

  if (!result.eligible) {
    return (
      <div className="space-y-6 max-w-xl mx-auto">
        <div className="premium-card text-center space-y-4">
          <XCircle className="w-12 h-12 text-muted-foreground mx-auto" />
          <div>
            <h1 className="text-xl font-bold text-foreground">{result.headline}</h1>
            <p className="text-muted-foreground text-sm mt-2 leading-relaxed">{result.summary}</p>
          </div>
        </div>

        {result.reasons.length > 0 && (
          <div className="premium-card space-y-2">
            {result.reasons.map((r, i) => (
              <p key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 shrink-0 mt-2" />
                {r}
              </p>
            ))}
          </div>
        )}

        <div className="info-block text-sm">
          <p className="font-semibold text-foreground mb-1">Other resources</p>
          <p className="text-muted-foreground">
            Try{" "}
            <a href="https://www.justfix.org" target="_blank" rel="noopener noreferrer" className="text-primary underline">
              JustFix.org
            </a>{" "}
            or call 311 for NYC housing help.
          </p>
        </div>

        <div className="text-center">
          <button onClick={onStartOver} className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl mx-auto">

      {/* Result header */}
      <div className={`premium-card space-y-4 ring-2 ${cfg.ringClass}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <span className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full border mb-3 ${cfg.badgeClass}`}>
              {cfg.label}
            </span>
            <h1 className="text-xl font-bold text-foreground leading-snug">
              {result.headline}
            </h1>
            <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
              {result.summary}
            </p>
          </div>
        </div>

        <Button
          variant="cta"
          size="lg"
          className="w-full"
          onClick={() => navigate("/intake/hp-action")}
        >
          Start HP Action intake
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Urgent flags */}
      {result.urgentFlags.length > 0 && (
        <div className="warning-block space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Zap className="w-4 h-4 text-warning" />
            Urgent conditions detected
          </h2>
          <ul className="space-y-1">
            {result.urgentFlags.map((flag, i) => (
              <li key={i} className="text-sm text-foreground/80 pl-6 capitalize">
                • {flag}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground pl-6">
            You can call 311 now to request an emergency HPD inspection in parallel with filing.
          </p>
        </div>
      )}

      {/* Reasons */}
      <div className="premium-card space-y-3">
        <SectionHeading>Why you qualify</SectionHeading>
        <ul className="space-y-2">
          {result.reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              {r}
            </li>
          ))}
        </ul>
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="flat-card space-y-2 border-warning/30 bg-warning/5">
          <SectionHeading>Things to address first</SectionHeading>
          <ul className="space-y-2">
            {result.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
                <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Next steps */}
      {result.nextSteps.length > 0 && (
        <div className="premium-card space-y-1">
          <SectionHeading>
            <ListChecks className="w-3.5 h-3.5 inline mr-1.5" />
            What to do next
          </SectionHeading>
          <div className="divide-y divide-border/50">
            {result.nextSteps.map((s) => (
              <NextStepItem key={s.step} step={s} />
            ))}
          </div>
        </div>
      )}

      {/* Bottom CTA repeat */}
      <div className="text-center space-y-3">
        <Button
          variant="cta"
          size="lg"
          onClick={() => navigate("/intake/hp-action")}
        >
          Start HP Action intake
          <ArrowRight className="w-4 h-4" />
        </Button>
        <div>
          <button
            onClick={onStartOver}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Start over with different answers
          </button>
        </div>
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground/60 text-center leading-relaxed pb-4">
        This evaluation is a general guide, not legal advice. Recourse does not guarantee any outcome.
      </p>

    </div>
  );
}
