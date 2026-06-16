import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import InternationalMiles from "./pages/InternationalMiles";
import UserPontos from "./pages/UserPontos";
import UserMilhas from "./pages/UserMilhas";
import Auth from "./pages/Auth";
import Cotacao from "./pages/Cotacao";
import Contas from "./pages/Contas";
import Transacoes from "./pages/Transacoes";
import { ProtectedRoute } from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/" element={<Index />} />
          <Route path="/user-milhas/:userId" element={<ProtectedRoute><UserMilhas /></ProtectedRoute>} />
          <Route path="/user-pontos/:userId" element={<ProtectedRoute><UserPontos /></ProtectedRoute>} />
          <Route path="/international-miles/:userId" element={<ProtectedRoute><InternationalMiles /></ProtectedRoute>} />
          <Route path="/cotacao" element={<ProtectedRoute><Cotacao /></ProtectedRoute>} />
          <Route path="/contas" element={<ProtectedRoute><Contas /></ProtectedRoute>} />
          <Route path="/transacoes" element={<ProtectedRoute><Transacoes /></ProtectedRoute>} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
