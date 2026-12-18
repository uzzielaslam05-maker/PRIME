import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery } from "@tanstack/react-query";
import { useGetHeatmapData, useGetWeeklyStats, useGetMonthlyStats, useGetCategoryBreakdown, useListHabits, useGetHabitStreak, getGetHeatmapDataQueryKey, getGetMonthlyStatsQueryKey } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { Flame, TrendingUp, Target, Award, CalendarDays, Star, Zap, CheckCircle2, Trophy, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const CHART_COLORS = ["#f97316","#22c55e","#3b82f6","#a855f7","#ec4899","#14b8a6"];

// Custom tooltip shared style
const tooltipStyle = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
};

function HeatmapGrid({ data }: { data: { date: string; rate: number; count: number }[] }) {
  const isMobile = useIsMobile();

  const getColor = (rate: number) => {
    if (rate === 0) return "bg-muted hover:bg-muted/70";
    if (rate < 0.25) return "bg-primary/20 hover:bg-primary/30";
    if (rate < 0.5)  return "bg-primary/45 hover:bg-primary/55";
    if (rate < 0.75) return "bg-primary/70 hover:bg-primary/80";
    return "bg-primary hover:bg-primary/90";
  };

  // Mobile: show last 26 weeks (6 months) with smaller dots to fit without scrolling.
  // Desktop: show the full year.
  const MAX_MOBILE_WEEKS = 26;

  let allWeeks: (typeof data[0] | null)[][] = [];
  let currentWeek: (typeof data[0] | null)[] = [];

  if (data.length > 0) {
    const firstDay = new Date(data[0].date).getDay();
    for (let i = 0; i < firstDay; i++) currentWeek.push(null);
    for (const day of data) {
      currentWeek.push(day);
      if (currentWeek.length === 7) { allWeeks.push(currentWeek); currentWeek = []; }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      allWeeks.push(currentWeek);
    }
  }

  const weeks = isMobile ? allWeeks.slice(-MAX_MOBILE_WEEKS) : allWeeks;
  const dotSize = isMobile ? "w-2.5 h-2.5" : "w-3.5 h-3.5";
  const gap = isMobile ? "gap-[3px]" : "gap-1";

  return (
    <>
      <div className={cn("flex", gap)}>
        {weeks.map((week, wi) => (
          <div key={wi} className={cn("flex flex-col", gap)}>
            {week.map((day, di) => (
              <div
                key={di}
                title={day ? `${day.date}: ${day.count} completion${day.count !== 1 ? "s" : ""}` : ""}
                className={cn(
                  dotSize,
                  "rounded-sm transition-all duration-150 cursor-default",
                  day ? getColor(day.rate) : "bg-transparent"
                )}
              />
            ))}
          </div>
        ))}
      </div>
      {isMobile && (
        <p className="text-[10px] text-muted-foreground mt-1.5">Last 6 months</p>
      )}
      <div className={cn("flex items-center gap-1.5 mt-3 text-xs text-muted-foreground")}>
        <span>Less</span>
        {["bg-muted","bg-primary/20","bg-primary/45","bg-primary/70","bg-primary"].map((c, i) => (
          <div key={i} className={cn(dotSize, "rounded-sm", c)} />
        ))}
        <span>More</span>
      </div>
    </>
  );
}

function HabitStreakCard({ habitId, name, color }: { habitId: number; name: string; color: string }) {
  const { data: streak } = useGetHabitStreak(habitId, {
    query: { queryKey: ["habit-streak", habitId] },
  });
  const rate = streak ? Math.round(streak.completionRate * 100) : 0;

  return (
    <div className="py-3.5">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <p className="text-sm font-semibold flex-1 min-w-0 truncate">{name}</p>
        {streak && (
          <div className="flex items-center gap-4 flex-shrink-0 text-right">
            <div>
              <p className="text-sm font-bold text-primary tabular-nums">{streak.currentStreak}d</p>
              <p className="text-[10px] text-muted-foreground">streak</p>
            </div>
            <div>
              <p className="text-sm font-bold tabular-nums">{streak.longestStreak}d</p>
              <p className="text-[10px] text-muted-foreground">best</p>
            </div>
            <div>
              <p className="text-sm font-bold tabular-nums">{streak.totalCompletions}</p>
              <p className="text-[10px] text-muted-foreground">total</p>
            </div>
          </div>
        )}
      </div>
      {streak && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: color }}
              initial={{ width: 0 }}
              animate={{ width: `${rate}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums w-8 text-right" style={{ color }}>{rate}%</span>
        </div>
      )}
    </div>
  );
}

type YearReview = {
  year: number;
  totalCompletions: number;
  activeDays: number;
  perfectDays: number;
  bestStreak: number;
  avgDailyRate: number;
  bestMonth: { name: string; count: number } | null;
  mostConsistentHabit: { name: string; color: string; rate: number; completions: number } | null;
  topCategory: { name: string; count: number } | null;
  monthlyBreakdown: { month: string; count: number; rate: number }[];
};

function YearInReview() {
  const now = new Date();
  const [reviewYear, setReviewYear] = useState(now.getFullYear());
  const [expanded, setExpanded] = useState(true);

  const { data, isLoading } = useQuery<YearReview>({
    queryKey: ["year-review", reviewYear],
    queryFn: () => fetch(`/api/analytics/year-review?year=${reviewYear}`).then((r) => r.json()),
  });

  const yearOptions = Array.from({ length: now.getFullYear() - 2019 }, (_, i) => now.getFullYear() - i);
  const isEmpty = !isLoading && data && data.totalCompletions === 0;

  return (
    <Card className="border-card-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <button className="flex items-center gap-2 text-left" onClick={() => setExpanded((e) => !e)}>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarDays size={16} className="text-primary" /> Year in Review
            </CardTitle>
            <ChevronDown size={16} className={cn("text-muted-foreground transition-transform duration-200", expanded ? "rotate-180" : "")} />
          </button>
          <Select value={String(reviewYear)} onValueChange={(v) => setReviewYear(Number(v))}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : isEmpty ? (
            <div className="py-8 text-center text-muted-foreground text-sm">
              No data recorded for {reviewYear}. Keep tracking and check back!
            </div>
          ) : data ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: CheckCircle2, color: "text-primary bg-primary/10", val: data.totalCompletions.toLocaleString(), label: "Completions" },
                  { icon: Flame, color: "text-orange-500 bg-orange-50 dark:bg-orange-950", val: `${data.bestStreak}d`, label: "Best Streak" },
                  { icon: Star, color: "text-yellow-500 bg-yellow-50 dark:bg-yellow-950", val: data.perfectDays, label: "Perfect Days" },
                  { icon: Zap, color: "text-green-600 bg-green-50 dark:bg-green-950", val: data.activeDays, label: "Active Days" },
                ].map(({ icon: Icon, color, val, label }, i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    className="rounded-xl border border-border bg-card p-4 text-center"
                  >
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-2", color)}>
                      <Icon size={16} />
                    </div>
                    <p className="text-2xl font-black tabular-nums">{val}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                  </motion.div>
                ))}
              </div>

              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                  <span>Average daily completion rate</span>
                  <span className="font-bold text-foreground">{Math.round(data.avgDailyRate * 100)}%</span>
                </div>
                <Progress value={data.avgDailyRate * 100} className="h-2 rounded-full" />
              </div>

              {data.monthlyBreakdown.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-widest">Monthly Activity</p>
                  <ResponsiveContainer width="100%" height={110}>
                    <BarChart data={data.monthlyBreakdown} barSize={16}>
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number, _n, props) => [`${props.payload.count} completions`, props.payload.month]} />
                      <Bar dataKey="count" radius={[5, 5, 2, 2]}>
                        {data.monthlyBreakdown.map((_, i) => (
                          <Cell key={i} fill={`hsl(24 95% ${53 + i * 1.5}%)`} opacity={0.85} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {data.bestMonth && (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200/60 dark:border-yellow-800/40">
                    <Trophy size={18} className="text-yellow-500 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Best Month</p>
                      <p className="font-bold text-sm">{data.bestMonth.name}</p>
                      <p className="text-xs text-muted-foreground">{data.bestMonth.count} completions</p>
                    </div>
                  </div>
                )}
                {data.mostConsistentHabit && (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
                    <div className="w-2.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: data.mostConsistentHabit.color }} />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Most Consistent</p>
                      <p className="font-bold text-sm truncate max-w-[120px]">{data.mostConsistentHabit.name}</p>
                      <p className="text-xs text-muted-foreground">{Math.round(data.mostConsistentHabit.rate * 100)}% rate</p>
                    </div>
                  </div>
                )}
                {data.topCategory && (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-800/40">
                    <Award size={18} className="text-purple-500 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Top Category</p>
                      <p className="font-bold text-sm">{data.topCategory.name}</p>
                      <p className="text-xs text-muted-foreground">{data.topCategory.count} completions</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </CardContent>
      )}
    </Card>
  );
}

// Animated bar for weekly chart
function CustomBar(props: any) {
  const { x, y, width, height, fill } = props;
  return (
    <motion.rect
      x={x} width={width} rx={6} ry={6}
      initial={{ y: y + height, height: 0 }}
      animate={{ y, height }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      fill={fill}
    />
  );
}

export default function Analytics() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data: heatmap, isLoading: heatmapLoading } = useGetHeatmapData(
    { year },
    { query: { queryKey: getGetHeatmapDataQueryKey({ year }) } }
  );
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklyStats();
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlyStats(
    { year, month },
    { query: { queryKey: getGetMonthlyStatsQueryKey({ year, month }) } }
  );
  const { data: categories } = useGetCategoryBreakdown();
  const { data: habits } = useListHabits();

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-black">Analytics</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your consistency, laid bare</p>
      </motion.div>

      {/* Heatmap */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card className="border-card-border hover:shadow-sm transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target size={16} className="text-primary" /> Completion Heatmap
              </CardTitle>
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: now.getFullYear() - 2019 }, (_, i) => now.getFullYear() - i).map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {heatmapLoading ? <Skeleton className="h-28 w-full rounded-xl" /> :
              heatmap ? <HeatmapGrid data={heatmap} /> : null}
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly & Monthly charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
          <Card className="border-card-border hover:shadow-sm transition-shadow h-full">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-primary" /> Weekly Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {weeklyLoading ? <Skeleton className="h-48 rounded-xl" /> : (
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={weekly ?? []} barSize={30} barGap={4}>
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "hsl(var(--muted))", radius: 6 }}
                      formatter={(val: number) => [`${Math.round(val * 100)}%`, "Completion"]}
                    />
                    <Bar dataKey="rate" radius={[7, 7, 2, 2]} shape={<CustomBar />}>
                      {(weekly ?? []).map((entry, i) => (
                        <Cell
                          key={i}
                          fill={entry.rate >= 0.8 ? "hsl(142 71% 45%)" : entry.rate >= 0.5 ? "hsl(24 95% 53%)" : "hsl(24 95% 75%)"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
          <Card className="border-card-border hover:shadow-sm transition-shadow h-full">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp size={16} className="text-primary" /> Monthly Trend
                </CardTitle>
                <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
                  <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m, i) => <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {monthlyLoading ? <Skeleton className="h-48 rounded-xl" /> : (
                <ResponsiveContainer width="100%" height={190}>
                  <LineChart data={monthly ?? []}>
                    <defs>
                      <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(24 95% 53%)" stopOpacity={0.15} />
                        <stop offset="100%" stopColor="hsl(24 95% 53%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickFormatter={(v) => v.slice(8)} axisLine={false} tickLine={false} interval={4} />
                    <YAxis hide domain={[0, 1]} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: number) => [`${Math.round(val * 100)}%`, "Rate"]}
                    />
                    <Line type="monotone" dataKey="rate" stroke="hsl(24 95% 53%)"
                      strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "hsl(24 95% 53%)" }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Category Breakdown */}
      {categories && categories.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
          <Card className="border-card-border hover:shadow-sm transition-shadow">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Award size={16} className="text-primary" /> By Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {categories.map((cat, i) => (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{cat.category}</span>
                        <Badge variant="secondary" className="text-xs">{cat.habitCount} habits</Badge>
                      </div>
                      <span className="text-sm font-black tabular-nums" style={{ color: CHART_COLORS[i % CHART_COLORS.length] }}>
                        {Math.round(cat.completionRate * 100)}%
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        initial={{ width: 0 }}
                        animate={{ width: `${cat.completionRate * 100}%` }}
                        transition={{ duration: 0.8, delay: i * 0.08, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Year in Review */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }}>
        <YearInReview />
      </motion.div>

      {/* Per-habit streaks */}
      {habits && habits.filter((h) => h.isActive).length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
          <Card className="border-card-border hover:shadow-sm transition-shadow">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Flame size={16} className="text-primary" /> Habit Streaks
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-0 pb-0">
              {habits.filter((h) => h.isActive).map((habit) => (
                <HabitStreakCard key={habit.id} habitId={habit.id} name={habit.name} color={habit.color} />
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
