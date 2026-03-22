import { useEffect, useRef, useState, useCallback } from "react";

/**
 * ProcessingLoader
 *
 * Full-screen overlay that runs for a fixed duration, cycles through optional
 * secondary messages with fade transitions, then calls onComplete().
 *
 * Props:
 *   waitMs            — total duration in ms            (default: 3000)
 *   mainMessage       — bold heading shown throughout
 *   secondaryMessages — string[] that appear + fade away sequentially (optional)
 *   onComplete        — called exactly once when the timer expires
 *
 * Usage:
 *   <ProcessingLoader
 *     waitMs={3000}
 *     mainMessage="Evaluating your claim"
 *     secondaryMessages={["Reviewing eligibility…", "Checking available evidence…"]}
 *     onComplete={handleDone}
 *   />
 */

export interface ProcessingLoaderProps {
  waitMs?: number;
  mainMessage: string;
  secondaryMessages?: string[];
  onComplete: () => void;
}

export default function ProcessingLoader({
  waitMs = 3000,
  mainMessage,
  secondaryMessages = [],
  onComplete,
}: ProcessingLoaderProps) {
  const [progress, setProgress]       = useState(0);       // 0–100
  const [msgIndex, setMsgIndex]       = useState(0);       // which secondary message
  const [msgVisible, setMsgVisible]   = useState(true);    // drives the fade
  const [entered, setEntered]         = useState(false);   // mount animation

  const doneRef  = useRef(false);
  const stableOk = useRef(onComplete);
  useEffect(() => { stableOk.current = onComplete; }, [onComplete]);

  // ── Mount entrance ───────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 30);
    return () => clearTimeout(t);
  }, []);

  // ── Progress + completion timer ──────────────────────────────────────────
  useEffect(() => {
    const start = performance.now();
    let raf: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct     = Math.min((elapsed / waitMs) * 100, 100);
      setProgress(pct);

      if (elapsed < waitMs) {
        raf = requestAnimationFrame(tick);
      } else if (!doneRef.current) {
        doneRef.current = true;
        stableOk.current();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [waitMs]);

  // ── Secondary message cycling ────────────────────────────────────────────
  // Each message gets an equal slice of waitMs.
  // At the boundary we fade out → swap text → fade in.
  useEffect(() => {
    if (secondaryMessages.length < 2) return;

    const FADE_MS = 320;
    const slotMs  = waitMs / secondaryMessages.length;

    // First message is already visible; start cycling after slotMs
    let current = 0;

    const cycle = () => {
      // fade out
      setMsgVisible(false);
      setTimeout(() => {
        current = (current + 1) % secondaryMessages.length;
        setMsgIndex(current);
        setMsgVisible(true);
      }, FADE_MS);
    };

    const interval = setInterval(cycle, slotMs);
    return () => clearInterval(interval);
  }, [secondaryMessages, waitMs]);

  // ── SVG ring geometry ────────────────────────────────────────────────────
  const R            = 38;
  const circumference = 2 * Math.PI * R;
  const dashOffset    = circumference * (1 - progress / 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background"
      role="status"
      aria-live="polite"
      aria-label={mainMessage}
      style={{
        opacity:    entered ? 1 : 0,
        transition: "opacity 250ms ease",
      }}
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 45% at 50% 50%, hsl(var(--primary)/0.07) 0%, transparent 68%)",
        }}
      />

      {/* Content card */}
      <div className="relative flex flex-col items-center gap-7 px-8 py-10 max-w-xs w-full mx-4">

        {/* ── Ring + inner spinner ────────────────────────────────── */}
        <div className="relative w-[100px] h-[100px] flex items-center justify-center">

          {/* Outer progress ring */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 96 96"
            style={{ transform: "rotate(-90deg)" }}
          >
            {/* Track */}
            <circle
              cx="48" cy="48" r={R}
              fill="none"
              stroke="hsl(var(--border))"
              strokeWidth="3.5"
            />
            {/* Fill */}
            <circle
              cx="48" cy="48" r={R}
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 60ms linear" }}
            />
          </svg>

          {/* Inner spinning ring */}
          <div
            aria-hidden
            style={{
              width:  44,
              height: 44,
              borderRadius: "50%",
              border: "2.5px solid transparent",
              borderTopColor:   "hsl(var(--primary))",
              borderRightColor: "hsl(var(--primary)/0.25)",
              animation: "pl-spin 0.85s linear infinite",
            }}
          />

          {/* Percentage label inside ring */}
          <span
            className="absolute text-[11px] font-bold text-primary tabular-nums"
            aria-hidden
          >
            {Math.round(progress)}%
          </span>
        </div>

        {/* ── Text block ─────────────────────────────────────────── */}
        <div className="text-center space-y-2.5 w-full">

          {/* Main message — stays constant */}
          <h2 className="text-lg font-bold text-foreground tracking-tight leading-snug">
            {mainMessage}
          </h2>

          {/* Secondary message — fades between items */}
          {secondaryMessages.length > 0 && (
            <p
              className="text-sm text-muted-foreground leading-relaxed"
              style={{
                minHeight:  "1.4rem",
                opacity:    msgVisible ? 1 : 0,
                transform:  msgVisible ? "translateY(0px)" : "translateY(5px)",
                transition: "opacity 320ms ease, transform 320ms ease",
              }}
            >
              {secondaryMessages[msgIndex]}
            </p>
          )}
        </div>

        {/* ── Thin progress bar ──────────────────────────────────── */}
        <div className="w-full h-[3px] bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full"
            style={{
              width:      `${progress}%`,
              transition: "width 60ms linear",
            }}
          />
        </div>

      </div>

      {/* Scoped keyframe — avoids polluting global CSS */}
      <style>{`@keyframes pl-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}