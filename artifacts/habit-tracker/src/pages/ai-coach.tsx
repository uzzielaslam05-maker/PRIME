import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain, Sparkles, AlertTriangle, TrendingUp, TrendingDown, Zap, Target,
  ChevronRight, RefreshCw, Plus, CheckCircle, Clock, Loader2, Lightbulb,
  Shield, Flame, Star
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────
interface BriefingData {
  focus: string;
  atRisk: { habit: string; reason: string; fix: string }[];
  encouragement: string;
  patterns: { type: "positive" | "negative"; text: string }[];
  needsRescue: boolean;
  rescuePlan: { message: string; steps: string[] } | null;
  generatedAt: string;
}

interface GoalPlan {
  planTitle: string;
  habits: {
    name: string;
    category: string;
    frequency: string;
    targetCount: number;
    description: string;
    timeOfDay: string;
    duration: string;
  }[];
  insight: string;
}

const TIME_COLORS: Record<string, string> = {
  Morning: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Afternoon: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  Evening: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  Anytime: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

const CATEGORY_COLORS: Record<string, string> = {
  Fitness: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  Study: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Health: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  Mindset: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  Finance: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
  Custom: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

// ── Morning Briefing ──────────────────────────────────────────────────────────
function MorningBriefing() {
  const { data, isLoading, isFetching, refetch } = useQuery<BriefingData>({
    queryKey: ["ai-coach-briefing"],
    queryFn: () => fetch("/api/ai/coach/briefing").then((r) => r.json()),
    staleTime: 1000 * 60 * 15,
  });

  return (
    <div className="space-y-4">
      {/* Focus card */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary/90 via-orange-500 to-amber-500 p-5 text-white shadow-lg shadow-primary/20">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-8 translate-x-8" />
        <div className="absolute bottom-0 left-0 w-20 h-20 rounded-full bg-white/5 translate-y-6 -translate-x-6" />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                <Flame size={14} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Today's Focus</span>
            </div>
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="text-[10px] bg-white/15 hover:bg-white/25 transition-colors px-2.5 py-1 rounded-full font-medium flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw size={9} className={isFetching ? "animate-spin" : ""} />
              {isFetching ? "Thinking…" : "Refresh"}
            </button>
          </div>

          {isLoading || isFetching ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-3/4 bg-white/20" />
              <Skeleton className="h-4 w-1/2 bg-white/15" />
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <p className="text-base font-bold leading-snug mb-3">{data?.focus}</p>
              <p className="text-sm opacity-85 leading-relaxed italic">"{data?.encouragement}"</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* At-risk habits */}
      {!isLoading && !isFetching && (data?.atRisk?.length ?? 0) > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-2xl border border-orange-200/70 dark:border-orange-800/40 bg-orange-50/80 dark:bg-orange-950/20 p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={14} className="text-orange-500" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-orange-700 dark:text-orange-400">At Risk Today</span>
          </div>
          <div className="space-y-3">
            {data!.atRisk.map((item, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-1.5 rounded-full bg-orange-400 flex-shrink-0 mt-0.5 self-stretch" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug">{item.habit}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.reason}</p>
                  <p className="text-xs text-orange-700 dark:text-orange-400 font-medium mt-1 flex items-center gap-1">
                    <Lightbulb size={10} /> {item.fix}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Smart patterns */}
      {!isLoading && !isFetching && (data?.patterns?.length ?? 0) > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-2xl border border-card-border bg-card p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={14} className="text-primary" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Smart Patterns</span>
          </div>
          <div className="space-y-2.5">
            {data!.patterns.map((p, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.07 }}
                className="flex gap-2.5 items-start"
              >
                {p.type === "positive"
                  ? <TrendingUp size={13} className="text-green-500 flex-shrink-0 mt-0.5" />
                  : <TrendingDown size={13} className="text-orange-500 flex-shrink-0 mt-0.5" />
                }
                <p className="text-xs text-foreground/80 leading-relaxed">{p.text}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Rescue mode */}
      {!isLoading && !isFetching && data?.needsRescue && data.rescuePlan && (
        <motion.div initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.3 }}
          className="rounded-2xl border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-blue-950/40 dark:to-indigo-950/20 p-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <Shield size={13} className="text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">Recovery Mode</span>
          </div>
          <p className="text-sm text-foreground/80 mb-3 leading-relaxed">{data.rescuePlan.message}</p>
          <div className="space-y-2">
            {data.rescuePlan.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <p className="text-xs text-foreground/75 leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ── Goal Builder ──────────────────────────────────────────────────────────────
function GoalBuilder() {
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState<GoalPlan | null>(null);
  const [addedAll, setAddedAll] = useState(false);

  const build = useMutation<GoalPlan, Error, string>({
    mutationFn: (g) =>
      fetch("/api/ai/coach/goal-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: g }),
      }).then(async (r) => {
        if (!r.ok) throw new Error(await r.text());
        return r.json();
      }),
    onSuccess: (data) => {
      setPlan(data);
      setAddedAll(false);
    },
  });

  const handleSubmit = () => {
    if (!goal.trim() || build.isPending) return;
    setPlan(null);
    build.mutate(goal.trim());
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-card-border bg-card p-4 space-y-3">
        <Textarea
          placeholder='e.g. "I want to gain muscle", "Become a better developer", "Improve my sleep"…'
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
          className="resize-none text-sm rounded-xl border-border/60 focus-visible:ring-primary/40 min-h-[80px]"
        />
        <Button
          onClick={handleSubmit}
          disabled={!goal.trim() || build.isPending}
          className="w-full gap-2 rounded-xl"
        >
          {build.isPending ? (
            <><Loader2 size={14} className="animate-spin" /> Building your plan…</>
          ) : (
            <><Sparkles size={14} /> Generate Habit Plan</>
          )}
        </Button>
      </div>

      {build.isError && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-700 dark:text-red-400"
        >
          Something went wrong. Try again.
        </motion.div>
      )}

      <AnimatePresence>
        {plan && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="space-y-3"
          >
            {/* Plan header */}
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-emerald-950/30 dark:to-teal-950/20 border border-emerald-200/70 dark:border-emerald-800/40 p-4">
              <div className="flex items-center gap-2 mb-1">
                <Star size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Your Plan</span>
              </div>
              <p className="text-base font-black">{plan.planTitle}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{plan.insight}</p>
            </div>

            {/* Habit list */}
            <div className="space-y-2">
              {plan.habits.map((habit, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="rounded-2xl border border-card-border bg-card p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Target size={14} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm leading-snug">{habit.name}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{habit.description}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <Badge variant="secondary" className={cn("text-[10px] font-medium", CATEGORY_COLORS[habit.category])}>
                          {habit.category}
                        </Badge>
                        <Badge variant="secondary" className={cn("text-[10px] font-medium", TIME_COLORS[habit.timeOfDay])}>
                          <Clock size={9} className="mr-1" />{habit.timeOfDay}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] font-medium bg-muted text-muted-foreground">
                          {habit.duration} · {habit.frequency}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Add all CTA */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {addedAll ? (
                <div className="rounded-2xl bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 p-4 flex items-center gap-2 text-sm text-green-700 dark:text-green-400 font-medium">
                  <CheckCircle size={16} /> Plan saved! Head to Habits to start tracking.
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-2">
                    Go to <strong>Habits → Add Habit</strong> to add these to your tracker, or use them as a blueprint.
                  </p>
                  <Button size="sm" variant="outline" className="gap-1.5 rounded-xl text-xs" onClick={() => setAddedAll(true)}>
                    <Plus size={12} /> Got it
                  </Button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AiCoach() {
  const [activeTab, setActiveTab] = useState<"briefing" | "goal">("briefing");

  return (
    <div className="space-y-5 max-w-xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center gap-3 mb-1">
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center"
          >
            <Brain size={18} className="text-primary" />
          </motion.div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">AI Coach</h1>
            <p className="text-xs text-muted-foreground">Powered by your real habit data</p>
          </div>
        </div>
      </motion.div>

      {/* Tab switcher */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex gap-1 p-1 bg-muted rounded-xl"
      >
        {([
          { key: "briefing", label: "Morning Briefing", icon: Flame },
          { key: "goal", label: "Goal Builder", icon: Target },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200",
              activeTab === key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </motion.div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === "briefing" ? <MorningBriefing /> : <GoalBuilder />}
        </motion.div>
      </AnimatePresence>

      {/* Feature chips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex flex-wrap gap-2 pt-1"
      >
        {[
          { icon: Zap, label: "Pattern Detection" },
          { icon: Shield, label: "Rescue Mode" },
          { icon: Sparkles, label: "Goal Builder" },
          { icon: ChevronRight, label: "Smart Nudges" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-1.5 px-2.5 py-1 bg-muted rounded-full text-[10px] font-medium text-muted-foreground">
            <Icon size={9} />
            {label}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
