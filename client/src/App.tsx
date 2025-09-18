import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import AuthPage from "@/pages/auth-page";
import AdminDashboard from "@/pages/admin-dashboard";
import ManagerDashboard from "@/pages/manager-dashboard";
import StudentDashboard from "@/pages/student-dashboard";
import ProfilePage from "@/pages/profile-page";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/admin/:rest*" component={AdminDashboard} requiredRole="admin" />
      <ProtectedRoute path="/manager/:rest*" component={ManagerDashboard} requiredRole="manager" />
      <ProtectedRoute path="/student/:rest*" component={StudentDashboard} requiredRole="student" />
      <ProtectedRoute path="/profile" component={ProfilePage} />
      <ProtectedRoute path="/" component={({ user }: { user: any }) => {
        // Redirect to role-specific dashboard
        if (user?.role === "admin") {
          window.location.href = "/admin/dashboard";
        } else if (user?.role === "manager") {
          window.location.href = "/manager/dashboard";
        } else if (user?.role === "student") {
          window.location.href = "/student/dashboard";
        }
        return <div>Redirecting...</div>;
      }} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
