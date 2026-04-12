import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Pages
import Index            from "./pages/Index";
import CaseSelection    from "./pages/CaseTypeSelection";
import CaseEvaluation   from "./pages/CaseEvaluation";
import Intake           from "./pages/Intake";
import SummaryPage      from "./pages/SummaryPage";
import LegalProcessPage from "./pages/LegalProcessPage";
import MyTimelinePage   from "./pages/MyTimelinePage";
import GetMyMoneyPage    from "./pages/GetMyMoneyPage";
import MyDocumentsPage  from "./pages/MyDocumentsPage";
import NotFound         from "./pages/NotFound";

// PDF / review
import PDFViewerPage     from "@/components/pdf/PDFViewerPage";
import AnswersReviewPage from "@/components/pdf/AnswersReviewPage";

// Admin
import LegalReview from "./pages/admin/LegalReview";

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
          <Route path="/start" element={<CaseSelection />} />

          {/* ── Evaluation (HP Action) ────────────────────────── */}
          <Route path="/evaluate" element={<CaseEvaluation />} />

          {/* ── Intake flow: Evaluation → Intake → Summary → LegalProcess ── */}
          <Route path="/intake/:claimType"                  element={<Intake />} />
          <Route path="/intake/:claimType/summary"          element={<SummaryPage />} />
          <Route path="/intake/:claimType/legal-process"    element={<LegalProcessPage />} />
          <Route path="/intake/:claimType/timeline"          element={<MyTimelinePage />} />
          <Route path="/intake/:claimType/getmymoney"        element={<GetMyMoneyPage />} />
          <Route path="/intake/:claimType/documents"         element={<MyDocumentsPage />} />

          {/* ── PDF generation (dev / direct) ─────────────────── */}
          <Route path="/pdf/:templateId" element={<PDFViewerPage />} />

          {/* ── Admin ─────────────────────────────────────────── */}
          <Route path="/admin/legal-review" element={<LegalReview />} />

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
