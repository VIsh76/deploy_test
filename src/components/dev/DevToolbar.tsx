import { useState } from "react";
import { Bug, Zap, SkipForward, ChevronDown, ChevronUp, FlaskConical } from "lucide-react";

/**
 * DEV TOOLBAR
 *
 * Only renders when import.meta.env.DEV === true.
 * Provides:
 *   - "Fill All"        → loads devSeedData into the form instantly
 *   - "Skip Step"       → advances without running validation
 *   - "Export JSON"     → opens /dev/questionnaire with current form state
 *
 * Usage in a Page component:
 *
 *   import DevToolbar from "@/components/dev/DevToolbar";
 *   import { devSeedData } from "@/hooks/useHPActionForm";
 *
 *   <DevToolbar
 *     formData={formData}
 *     seedData={devSeedData}
 *     onFillAll={(seed) => {
 *       Object.entries(seed).forEach(([k, v]) =>
 *         updateField(k as keyof HPActionFormData, v as any)
 *       );
 *     }}
 *     onSkipStep={handleForceNext}
 *     currentStep={currentStep}
 *     totalSteps={TOTAL_STEPS}
 *   />
 *
 * Then in the page, add a handleForceNext that increments step WITHOUT calling validateStep():
 *
 *   const handleForceNext = useCallback(() => {
 *     if (currentStep < TOTAL_STEPS) {
 *       setCurrentStep((s) => s + 1);
 *       updateStep(currentStep + 1);
 *       window.scrollTo({ top: 0, behavior: "smooth" });
 *     }
 *   }, [currentStep, updateStep]);
 */

interface DevToolbarProps<T extends Record<string, unknown>> {
  formData: T;
  seedData: T;
  onFillAll: (seed: T) => void;
  /** Advances the step WITHOUT validation — skip requirements */
  onSkipStep: () => void;
  currentStep: number;
  totalSteps: number;
}

function DevToolbar<T extends Record<string, unknown>>({
  formData,
  seedData,
  onFillAll,
  onSkipStep,
  currentStep,
  totalSteps,
}: DevToolbarProps<T>) {
  const [open, setOpen] = useState(false);
  const [filled, setFilled] = useState(false);

  // Hard gate — nothing renders in production
  if (!import.meta.env.DEV) return null;

  const handleFillAll = () => {
    onFillAll(seedData);
    setFilled(true);
    setTimeout(() => setFilled(false), 1500);
  };

  const handleExport = () => {
    const encoded = encodeURIComponent(JSON.stringify(formData, null, 2));
    window.open(`/dev/questionnaire?data=${encoded}`, "_blank");
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] font-mono text-xs select-none">
      {/* Collapsed pill */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-400 text-yellow-900 rounded-full shadow-lg font-bold hover:bg-yellow-300 transition-colors"
      >
        <FlaskConical className="w-3.5 h-3.5" />
        DEV
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
      </button>

      {/* Expanded panel */}
      {open && (
        <div className="absolute bottom-10 right-0 w-64 bg-zinc-900 text-zinc-100 rounded-xl shadow-2xl border border-zinc-700 overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-2 px-3 py-2 bg-zinc-800 border-b border-zinc-700">
            <Bug className="w-3.5 h-3.5 text-yellow-400" />
            <span className="font-bold text-yellow-400">Dev Toolbar</span>
            <span className="ml-auto text-zinc-500">
              step {currentStep}/{totalSteps}
            </span>
          </div>

          <div className="p-3 space-y-2">
            {/* Fill all fields with seed data */}
            <button
              onClick={handleFillAll}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg font-bold transition-colors ${
                filled
                  ? "bg-green-600 text-white"
                  : "bg-zinc-700 hover:bg-zinc-600 text-zinc-100"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-yellow-300" />
              {filled ? "✓ Filled!" : "Fill All Fields"}
            </button>

            {/* Skip step without validation */}
            <button
              onClick={onSkipStep}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 font-bold transition-colors"
            >
              <SkipForward className="w-3.5 h-3.5 text-sky-300" />
              Skip Step →
            </button>

            {/* Open JSON viewer */}
            <button
              onClick={handleExport}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 font-bold transition-colors"
            >
              <Bug className="w-3.5 h-3.5 text-cyan-400" />
              Export JSON Viewer
            </button>

            <p className="text-zinc-500 pt-1 leading-relaxed">
              Skip bypasses validation. Fill uses{" "}
              <code className="text-yellow-400">devSeedData</code>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default DevToolbar;
