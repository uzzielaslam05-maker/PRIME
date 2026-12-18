import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@workspace/replit-auth-web";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";

import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Habits from "@/pages/habits";
import HabitNew from "@/pages/habit-new";
import Analytics from "@/pages/analytics";
import Journal from "@/pages/journal";
import Gamification from "@/pages/gamification";
import AiCoach from "@/pages/ai-coach";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="bg-primary/10 text-primary p-3 rounded-2xl animate-pulse">
          <Flame size={24} />
        </div>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    </div>
  );
}

function LoginScreen({ login }: { login: () => void }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-10 text-center">
        <div className="flex flex-col items-center gap-5">
          <div className="bg-primary text-primary-foreground p-4 rounded-2xl shadow-lg">
            <Flame size={32} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight">PRIME</h1>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              Build habits that stick.<br />Your progress, everywhere you go.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Button
            onClick={login}
            size="lg"
            className="w-full rounded-xl gap-2 shadow-sm text-base h-12"
          >
            Sign in to continue
          </Button>
          <p className="text-xs text-muted-foreground">
            Progress is automatically saved across all your devices
          </p>
        </div>
      </div>
    </div>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <LoginScreen login={login} />;
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/dashboard">
        <AppLayout><Dashboard /></AppLayout>
      </Route>
      <Route path="/habits/new">
        <AppLayout><HabitNew /></AppLayout>
      </Route>
      <Route path="/habits">
        <AppLayout><Habits /></AppLayout>
      </Route>
      <Route path="/analytics">
        <AppLayout><Analytics /></AppLayout>
      </Route>
      <Route path="/journal">
        <AppLayout><Journal /></AppLayout>
      </Route>
      <Route path="/gamification">
        <AppLayout><Gamification /></AppLayout>
      </Route>
      <Route path="/ai-coach">
        <AppLayout><AiCoach /></AppLayout>
      </Route>
      <Route>
        <AppLayout><NotFound /></AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="prime-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthGate>
              <Router />
            </AuthGate>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
