import { Link, useLocation } from "wouter";
import { Home, ListChecks, BarChart2, BookOpen, Trophy, Flame, Plus, Sun, Moon, Brain, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@workspace/replit-auth-web";

interface LayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();

  const mobileNav = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Habits", href: "/habits", icon: ListChecks },
    { name: "Analytics", href: "/analytics", icon: BarChart2 },
    { name: "AI Coach", href: "/ai-coach", icon: Brain },
    { name: "Journal", href: "/journal", icon: BookOpen },
  ];

  const desktopNav = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Habits", href: "/habits", icon: ListChecks },
    { name: "Analytics", href: "/analytics", icon: BarChart2 },
    { name: "AI Coach", href: "/ai-coach", icon: Brain },
    { name: "Journal", href: "/journal", icon: BookOpen },
    { name: "Achievements", href: "/gamification", icon: Trophy },
  ];

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const isActive = (href: string) =>
    location === href || (href !== "/" && location.startsWith(href));

  const displayName = user?.firstName || user?.email?.split("@")[0] || "User";
  const initials = (user?.firstName?.[0] ?? user?.email?.[0] ?? "U").toUpperCase();

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 border-r border-sidebar-border bg-sidebar flex-shrink-0 flex-col fixed top-0 left-0 h-screen z-30">
        <div className="p-5 flex-1 overflow-y-auto">
          <Link href="/dashboard" className="flex items-center gap-2.5 mb-8 group">
            <motion.div
              whileHover={{ scale: 1.08, rotate: -5 }}
              transition={{ type: "spring", stiffness: 400, damping: 15 }}
              className="bg-primary text-primary-foreground p-1.5 rounded-xl shadow-sm"
            >
              <Flame size={17} />
            </motion.div>
            <span className="font-black text-lg tracking-tight text-sidebar-foreground">PRIME</span>
          </Link>

          <nav className="space-y-0.5">
            {desktopNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link key={item.name} href={item.href}>
                  <div className="relative">
                    {active && (
                      <motion.div
                        layoutId="sidebar-active"
                        className="absolute inset-0 rounded-xl bg-sidebar-accent"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span
                      className={cn(
                        "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer",
                        active
                          ? "text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/55 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon
                        size={16}
                        className={cn(
                          "transition-colors flex-shrink-0",
                          active ? "text-primary" : "text-sidebar-foreground/35"
                        )}
                      />
                      {item.name}
                      {active && (
                        <motion.div
                          layoutId="sidebar-dot"
                          className="ml-auto w-1.5 h-1.5 rounded-full bg-primary"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                    </span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-sidebar-border space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            className="w-full justify-start gap-2 text-sidebar-foreground/55 hover:text-sidebar-foreground hover:bg-sidebar-accent/40 rounded-xl"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            <span className="text-xs">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </Button>
          <Link href="/habits/new">
            <Button className="w-full gap-2 rounded-xl shadow-sm" size="sm">
              <Plus size={14} /> New Habit
            </Button>
          </Link>

          {user && (
            <div className="flex items-center gap-2 pt-2 border-t border-sidebar-border mt-1">
              <div className="w-7 h-7 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                {initials}
              </div>
              <p className="text-xs font-medium text-sidebar-foreground/70 truncate flex-1 min-w-0">
                {displayName}
              </p>
              <Button
                variant="ghost"
                size="icon"
                onClick={logout}
                className="h-6 w-6 rounded-lg flex-shrink-0 text-sidebar-foreground/40 hover:text-sidebar-foreground"
                title="Sign out"
              >
                <LogOut size={12} />
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 h-14 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
            <Flame size={15} />
          </div>
          <span className="font-black tracking-tight">PRIME</span>
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={toggleTheme} className="rounded-lg">
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </Button>
          {user && (
            <Button variant="ghost" size="sm" onClick={logout} className="rounded-lg" title="Sign out">
              <LogOut size={15} />
            </Button>
          )}
          <Link href="/habits/new">
            <Button size="sm" className="gap-1 rounded-lg shadow-sm">
              <Plus size={13} /> New
            </Button>
          </Link>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-t border-border flex safe-area-inset-bottom">
        {mobileNav.map((item) => {
          const active = isActive(item.href);
          return (
            <Link key={item.name} href={item.href} className="flex-1">
              <span className={cn(
                "flex flex-col items-center gap-0.5 py-2.5 px-1 text-[10px] font-medium transition-colors relative",
                active ? "text-primary" : "text-muted-foreground"
              )}>
                {active && (
                  <motion.div
                    layoutId="mobile-nav-active"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-primary rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <item.icon size={19} className={cn(active ? "text-primary" : "")} />
                <span className="truncate">{item.name === "AI Coach" ? "AI" : item.name.split(" ")[0]}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Main content */}
      <main className="flex-1 md:ml-60 pt-14 md:pt-0 pb-16 md:pb-0 min-h-screen">
        <div className="p-5 md:p-8 max-w-5xl mx-auto">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
