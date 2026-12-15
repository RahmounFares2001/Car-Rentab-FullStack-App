
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { Layout } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Reservations from "./pages/Reservations";
import Vehicles from "./pages/Vehicles";
import Clients from "./pages/Clients";
import Prolongations from "./pages/Prolongations";
import Login from "./pages/Login";
import { ResetPassword } from "./pages/ResetPassword";
import ProtectedAdminRoute from "./utils/ProtectedAdminRoute";

const queryClient = new QueryClient();

const LayoutWrapper = () => {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/resetPassword" element={<ResetPassword />} />
          

          <Route path="/adminDashboard" element={
            <ProtectedAdminRoute>
              <LayoutWrapper/>           
            </ProtectedAdminRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="reservations" element={<Reservations />} />
              <Route path="prolongation" element={<Prolongations />} />
              <Route path="vehicles" element={<Vehicles />} />
              <Route path="clients" element={<Clients />} />
          </Route>

        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;