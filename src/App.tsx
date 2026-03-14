import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Start from "./pages/Start";
import Intake from "./pages/Intake";
import HPActionIntake from "./pages/HPActionIntake";
import NotFound from "./pages/NotFound";

//Test:
import DevQuestionnaireViewer from "./pages/__dev__/DevQuestionnaireViewer";
import PDFViewerPage from "@/components/pdf/PDFViewerPage"

const queryClient = new QueryClient();

import DevLanding from "./pages/__dev__/DevLanding";
// ...


const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/dev/*" element={<DevLanding />} />
          <Route path="/start" element={<Start />} />
          <Route path="/intake" element={<Intake />} />
          <Route path="/hp-action" element={<HPActionIntake />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/pdf/:templateId" element={<PDFViewerPage />} />
          {import.meta.env.DEV && (  <Route path="/dev/questionnaire" element={<DevQuestionnaireViewer />} />)}
          </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
