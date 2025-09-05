import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import QRCodes from "@/pages/qr-codes";
import Analytics from "@/pages/analytics";
import Login from "@/pages/login";
import Register from "@/pages/register";
import { AdminPage } from "@/pages/admin";
import { ActivatePage } from "@/pages/activate";
import { ApiDocsPage } from "@/pages/api-docs";
import "./i18n"; // Initialize i18n

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Protected routes */}
      {isAuthenticated ? (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/qr-codes" component={QRCodes} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/admin" component={AdminPage} />
          <Route path="/activate" component={ActivatePage} />
          <Route path="/api-docs" component={ApiDocsPage} />
        </>
      ) : (
        <>
          {/* Landing page for non-authenticated users */}
          <Route path="/" component={Landing} />
        </>
      )}
      
      {/* 404 page */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
