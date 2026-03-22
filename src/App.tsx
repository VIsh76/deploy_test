import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Pages
import Index              from "./pages/Index";
import Start              from "./pages/Start";
import Intake             from "./pages/Intake";            // legacy security deposit
import DepositPage        from "./pages/DepositPage";       // new deposit questionnaire
import CaseEvaluation     from "./pages/CaseEvaluation";    // /evaluate
import HPActionIntake     from "./pages/HPActionIntake";    // /intake/hp-action
import HPActionNextSteps  from "./pages/HPActionNextSteps"; // /intake/hp-action/next-steps
import NotFound           from "./pages/NotFound";

// PDF / review
import PDFViewerPage      from "@/components/pdf/PDFViewerPage";
import AnswersReviewPage  from "@/components/pdf/AnswersReviewPage";

// Dev
import DevLanding             from "./pages/__dev__/DevLanding";
import DevQuestionnaireViewer from "./pages/__dev__/DevQuestionnaireViewer";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>

          {/* ── Marketing ─────────────────────────────────────── */}
          <Route path="/"      element={<Index />} />
          <Route path="/start" element={<Start />} />

          {/* ── Case Evaluation ───────────────────────────────── */}
          <Route path="/evaluate" element={<CaseEvaluation />} />

          {/* ── HP Action intake flow ─────────────────────────── */}
          <Route path="/intake/hp-action"            element={<HPActionIntake />} />
          <Route path="/intake/hp-action/next-steps" element={<HPActionNextSteps />} />

          {/* ── Deposit intake flow ───────────────────────────── */}
          <Route path="/intake/deposit" element={<DepositPage />} />

          {/* ── Legacy redirects ──────────────────────────────── */}
          <Route path="/hp-action" element={<Navigate to="/intake/hp-action" replace />} />
          <Route path="/intake"    element={<Intake />} />  {/* legacy — unchanged */}

          {/* ── PDF generation ────────────────────────────────── */}
          <Route path="/pdf/:templateId" element={<PDFViewerPage />} />

          {/* ── Dev ───────────────────────────────────────────── */}
          <Route path="/dev/*"                             element={<DevLanding />} />
          <Route path="/dev/questionnaires/answers-review" element={<AnswersReviewPage />} />
          {import.meta.env.DEV && (
            <Route path="/dev/questionnaire" element={<DevQuestionnaireViewer />} />
          )}

          <Route path="*" element={<NotFound />} />

        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;