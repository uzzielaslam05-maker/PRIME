import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence, useSpring, useTransform } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetDashboardStats, useGetTodayCompletions, useListHabits,
  useCompleteHabit, useUncompleteHabit,
  getGetDashboardStatsQueryKey, getGetTodayCompletionsQueryKey, getListHabitsQueryKey
} from "@workspace/api-client-react";
import { Flame, CheckCircle, Circle, Plus, ArrowRight, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useConfetti } from "@/hooks/useConfetti";

// ── Animated number counter ──────────────────────────────────────────────────
function AnimatedNumber({ value, duration = 900 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value === 0) { setDisplay(0); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const e = 1 - Math.pow(1 - p, 4);
      setDisplay(Math.round(e * value));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value, duration]);
  return <>{display}</>;
}

// ── Circular SVG progress ring ───────────────────────────────────────────────
function ProgressRing({ pct, size = 120, stroke = 10 }: { pct: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const circ = r * 2 * Math.PI;
  const offset = circ - (Math.min(pct, 100) / 100) * circ;
  const isDone = pct >= 100;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="currentColor" className="text-muted/30" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={isDone ? "hsl(142 71% 45%)" : "hsl(24 95% 53%)"}
        strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

// ── Streak flame (CSS-animated) ──────────────────────────────────────────────
function StreakFlame({ streak }: { streak: number }) {
  if (streak === 0) return <span className="text-lg font-black tabular-nums text-muted-foreground">0d</span>;
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-lg font-black tabular-nums">{streak}d</span>
      <motion.div
        animate={{ scale: [1, 1.15, 1], y: [0, -2, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        className="flame-glow"
      >
        <Flame size={18} className="text-orange-500 drop-shadow-[0_0_6px_rgba(249,115,22,0.7)]" />
      </motion.div>
    </div>
  );
}

// ── Floating XP toast ─────────────────────────────────────────────────────────
interface Toast { id: number; label: string; x: number; y: number }

export default function Dashboard() {
  const qc = useQueryClient();
  const { fire, celebrate } = useConfetti();
  const today = format(new Date(), "yyyy-MM-dd");

  const [optimisticDone, setOptimisticDone] = useState<Set<number>>(new Set());
  const [optimisticUndone, setOptimisticUndone] = useState<Set<number>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showAllDone, setShowAllDone] = useState(false);
  const prevAllDone = useRef(false);

  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: todayCompletions } = useGetTodayCompletions();
  const { data: habits, isLoading: habitsLoading } = useListHabits();

  const serverDoneIds = new Set(todayCompletions?.map((c) => c.habitId) ?? []);
  const activeHabits = habits?.filter((h) => h.isActive) ?? [];

  const isDone = useCallback((id: number) =>
    (serverDoneIds.has(id) || optimisticDone.has(id)) && !optimisticUndone.has(id),
    [serverDoneIds, optimisticDone, optimisticUndone]
  );

  const doneCount = activeHabits.filter((h) => isDone(h.id)).length;
  const pct = activeHabits.length > 0 ? Math.round((doneCount / activeHabits.length) * 100) : 0;
  const allDone = activeHabits.length > 0 && doneCount === activeHabits.length;

  useEffect(() => {
    if (allDone && !prevAllDone.current) {
      setShowAllDone(true);
      celebrate();
      const t = setTimeout(() => setShowAllDone(false), 5000);
      prevAllDone.current = true;
      return () => clearTimeout(t);
    }
    if (!allDone) prevAllDone.current = false;
  }, [allDone, celebrate]);

  const completeHabit = useCompleteHabit({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetTodayCompletionsQueryKey() });
        qc.invalidateQueries({ queryKey: getListHabitsQueryKey() });
      },
      onError: (_err, variables) => {
        setOptimisticDone((prev) => { const s = new Set(prev); s.delete(variables.id); return s; });
      },
    },
  });

  const uncompleteHabit = useUncompleteHabit({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetTodayCompletionsQueryKey() });
        qc.invalidateQueries({ queryKey: getListHabitsQueryKey() });
      },
      onError: (_err, variables) => {
        setOptimisticUndone((prev) => { const s = new Set(prev); s.delete(variables.id); return s; });
      },
    },
  });

  const handleToggle = (habitId: number, habitName: string, e: React.MouseEvent) => {
    if (isDone(habitId)) {
      setOptimisticUndone((prev) => new Set([...prev, habitId]));
      setOptimisticDone((prev) => { const s = new Set(prev); s.delete(habitId); return s; });
      uncompleteHabit.mutate({ id: habitId });
    } else {
      setOptimisticDone((prev) => new Set([...prev, habitId]));
      setOptimisticUndone((prev) => { const s = new Set(prev); s.delete(habitId); return s; });
      completeHabit.mutate({ id: habitId, data: { date: today, count: 1 } });

      // Confetti burst from click position
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      fire(x, y);

      const id = Date.now();
      setToasts((prev) => [...prev, { id, label: habitName, x, y }]);
    }
  };

  const weeklyPct = stats ? Math.round((stats.weeklySuccessRate ?? 0) * 100) : 0;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 5)  return "Working late 🌙";
    if (h < 12) return "Good morning 👋";
    if (h < 17) return "Good afternoon ☀️";
    if (h < 21) return "Good evening 🌆";
    return "Good night 🌙";
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-start justify-between"
      >
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
          <h1 className="text-[1.6rem] font-black leading-tight tracking-tight">{getGreeting()}</h1>
        </div>
        <Link href="/habits/new">
          <Button size="sm" className="gap-1.5 shrink-0 rounded-xl shadow-sm mt-1">
            <Plus size={13} />
            <span>New</span>
          </Button>
        </Link>
      </motion.div>

      {/* Hero Progress Card */}
      {statsLoading ? (
        <Skeleton className="h-[130px] rounded-2xl" />
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className={cn(
            "border-2 overflow-hidden transition-all duration-500",
            allDone ? "border-green-300 dark:border-green-700" : "border-card-border"
          )}>
            <CardContent className="p-5">
              <div className="flex items-center gap-5">
                {/* Ring */}
                <div className="relative flex-shrink-0">
                  <ProgressRing pct={pct} size={104} stroke={9} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <AnimatePresence mode="wait">
                      {allDone ? (
                        <motion.span key="done" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400 }}
                          className="text-2xl">🎉</motion.span>
                      ) : (
                        <motion.div key="pct" className="text-center">
                          <span className="text-xl font-black tabular-nums leading-none">{pct}%</span>
                          <span className="block text-[10px] text-muted-foreground">done</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Stats grid */}
                <div className="flex-1 grid grid-cols-2 gap-y-3 gap-x-2">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Today</p>
                    <p className="text-base font-black tabular-nums leading-none">
                      {doneCount}
                      <span className="text-muted-foreground font-normal text-sm"> / {activeHabits.length}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Streak</p>
                    <StreakFlame streak={stats?.currentStreak ?? 0} />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Weekly</p>
                    <p className="text-base font-black tabular-nums leading-none">
                      <AnimatedNumber value={weeklyPct} />%
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Score</p>
                    <p className="text-base font-black tabular-nums leading-none flex items-center gap-1">
                      <AnimatedNumber value={stats?.productivityScore ?? 0} />
                      <Sparkles size={11} className="text-primary opacity-60" />
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* All-done celebration */}
      <AnimatePresence>
        {showAllDone && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="rounded-2xl overflow-hidden"
          >
            <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white px-5 py-4 flex items-center gap-3">
              <span className="text-2xl">🏆</span>
              <div>
                <p className="font-black text-sm">Perfect day — all {activeHabits.length} habits done!</p>
                <p className="text-xs opacity-80 mt-0.5">You're unstoppable. See you tomorrow.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Today's Habits */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-black">Today's Habits</h2>
          <Link href="/habits">
            <span className="text-xs text-primary hover:underline cursor-pointer flex items-center gap-1 font-semibold">
              Manage <ArrowRight size={10} />
            </span>
          </Link>
        </div>

        {habitsLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-[68px] rounded-2xl" />)}
          </div>
        ) : activeHabits.length === 0 ? (
          <Card className="border-dashed border-2 border-muted">
            <CardContent className="py-10 text-center">
              <Flame size={30} className="text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-muted-foreground font-medium mb-4 text-sm">No habits yet. Time to build something.</p>
              <Link href="/habits/new">
                <Button size="sm" className="gap-2 rounded-xl">
                  <Plus size={13} /> Create your first habit
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {activeHabits.map((habit, i) => {
              const done = isDone(habit.id);
              return (
                <motion.div
                  key={habit.id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.045, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  {/* Floating completion toast */}
                  <AnimatePresence>
                    {toasts.filter(t => t.label === habit.name).map(t => (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 1, y: 0, scale: 0.9 }}
                        animate={{ opacity: 0, y: -40, scale: 1.1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.75, ease: "easeOut" }}
                        onAnimationComplete={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
                        className="pointer-events-none absolute -top-1 right-10 z-30 text-[11px] font-black text-white bg-green-500 px-2.5 py-1 rounded-full shadow-lg"
                      >
                        ✓ +XP
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  <motion.div
                    whileTap={{ scale: 0.975 }}
                    onClick={(e) => handleToggle(habit.id, habit.name, e)}
                    className={cn(
                      "relative flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer group select-none overflow-hidden",
                      done
                        ? "border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/30"
                        : "border-card-border bg-card hover:shadow-sm active:bg-muted/20"
                    )}
                    style={!done ? { borderLeftColor: habit.color, borderLeftWidth: 4 } : {}}
                  >
                    {/* Completion sweep background */}
                    <AnimatePresence>
                      {done && (
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          exit={{ scaleX: 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          style={{ originX: 0, backgroundColor: habit.color + "10" }}
                          className="absolute inset-0 rounded-2xl"
                        />
                      )}
                    </AnimatePresence>

                    {/* Check circle */}
                    <div className="relative flex-shrink-0 z-10">
                      <AnimatePresence mode="wait">
                        {done ? (
                          <motion.div key="done"
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            transition={{ type: "spring", stiffness: 550, damping: 22 }}
                          >
                            <CheckCircle size={28} className="text-green-500 drop-shadow-sm" />
                          </motion.div>
                        ) : (
                          <motion.div key="undone">
                            <Circle size={28} style={{ color: habit.color }}
                              className="opacity-25 group-hover:opacity-50 transition-opacity" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Name + category */}
                    <div className="flex-1 min-w-0 z-10">
                      <p className={cn(
                        "font-semibold text-sm leading-snug truncate transition-all duration-300",
                        done && "line-through opacity-45"
                      )}>
                        {habit.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{habit.category} · {habit.frequency}</p>
                    </div>

                    {/* Color pip */}
                    <motion.div
                      animate={done ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0 z-10"
                      style={{ backgroundColor: habit.color }}
                    />
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          <h2 className="text-base font-black mb-3">Recent Activity</h2>
          <Card className="border-card-border divide-y divide-border">
            <CardContent className="pt-0 pb-0">
              {stats.recentActivity.slice(0, 5).map((activity) => {
                const habit = habits?.find((h) => h.id === activity.habitId);
                return (
                  <div key={activity.id} className="flex items-center gap-3 py-3">
                    <div className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: habit?.color ?? "hsl(24 95% 53%)" }} />
                    <p className="text-sm font-medium flex-1 truncate">{habit?.name ?? "Habit"}</p>
                    <p className="text-xs text-muted-foreground flex-shrink-0">{activity.date}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
