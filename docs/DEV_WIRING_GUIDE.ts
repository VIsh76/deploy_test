/**
 * HOW TO WIRE DEV TOOLS INTO HPActionIntake.tsx (and Intake.tsx)
 * 
 * Three changes needed:
 *   1. Import the dev hooks/components
 *   2. Add fillWithDefaults + forceAdvanceStep via useDevForm
 *   3. Render <DevToolbar> at the bottom of the JSX
 *   4. Add the /dev/questionnaire route in App.tsx
 * 
 * ─────────────────────────────────────────────────────────────
 * STEP 1 — Imports (add to top of HPActionIntake.tsx)
 * ─────────────────────────────────────────────────────────────
 */

// Add these imports to HPActionIntake.tsx:
import DevToolbar from "@/components/dev/DevToolbar";
import useDevForm from "@/hooks/useDevForm";
import { HP_ACTION_DEV_SEED } from "@/dev/devSeeds";

// ─────────────────────────────────────────────────────────────
// STEP 2 — Hook (inside the HPActionIntake component body)
// ─────────────────────────────────────────────────────────────

const { fillWithDefaults, forceAdvanceStep } = useDevForm<HPActionFormData>({
  updateField,           // already comes from useHPActionForm()
  setCurrentStep,        // you already have: const [currentStep, setCurrentStep] = useState(...)
  currentStep,
  totalSteps: TOTAL_STEPS,
});

// ─────────────────────────────────────────────────────────────
// STEP 3 — Render DevToolbar (add just before the closing </div> of the page)
// ─────────────────────────────────────────────────────────────

/*
  Place this at the very bottom of the returned JSX, inside the outer <div>:

  <DevToolbar
    formData={formData}
    onFillDefaults={() => fillWithDefaults(HP_ACTION_DEV_SEED)}
    onSkipStep={() => forceAdvanceStep()}
    onSkipToEnd={() => forceAdvanceStep(TOTAL_STEPS - 1)}
    onClear={clearDraft}
    totalSteps={TOTAL_STEPS}
    currentStep={currentStep}
  />
*/

// ─────────────────────────────────────────────────────────────
// STEP 4 — App.tsx route (add the dev route, guarded by import.meta.env.DEV)
// ─────────────────────────────────────────────────────────────

/*
  In src/App.tsx, add this import at the top:
  
    import DevQuestionnaireViewer from "./pages/DevQuestionnaireViewer";
  
  Then inside <Routes>, add:
  
    {import.meta.env.DEV && (
      <Route path="/dev/questionnaire" element={<DevQuestionnaireViewer />} />
    )}
  
  The route won't exist in production builds — Vite strips import.meta.env.DEV
  to `false` and tree-shakes the component out.
*/

// ─────────────────────────────────────────────────────────────
// STEP 5 — File locations (where to put the new files)
// ─────────────────────────────────────────────────────────────

/*
  src/
  ├── components/
  │   └── dev/
  │       └── DevToolbar.tsx            ← the floating toolbar
  ├── hooks/
  │   └── useDevForm.ts                 ← fill + skip utilities
  ├── dev/
  │   └── devSeeds.ts                   ← seed data for all questionnaires
  └── pages/
      └── DevQuestionnaireViewer.tsx    ← the /dev/questionnaire page
*/

export {}; // makes this a module (TS requirement for .ts files with no exports)
