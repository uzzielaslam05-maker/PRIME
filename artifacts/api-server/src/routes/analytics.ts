import { Router } from "express";
import { db } from "@workspace/db";
import { completionsTable, habitsTable } from "@workspace/db";
import { eq, and, gte, lte, inArray, desc } from "drizzle-orm";
import {
  GetHabitStreakParams,
  GetHabitHistoryParams,
  GetHabitHistoryQueryParams,
  GetHeatmapDataQueryParams,
  GetMonthlyStatsQueryParams,
} from "@workspace/api-zod";

export const analyticsRouter = Router({ mergeParams: true });

const QUOTES = [
  "The secret of your future is hidden in your daily routine.",
  "Discipline is choosing between what you want now and what you want most.",
  "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
  "Small daily improvements are the key to staggering long-term results.",
  "Motivation gets you started. Habit keeps you going.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "You don't rise to the level of your goals. You fall to the level of your systems.",
  "The only way to do great work is to love what you do — and do it every day.",
  "Consistency is more important than intensity.",
  "Every action you take is a vote for the type of person you wish to become.",
];

function computeStreak(dates: string[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };
  const sorted = [...new Set(dates)].sort().reverse();
  let current = 0;
  let longest = 0;
  let streak = 0;
  const today = new Date().toISOString().split("T")[0];
  let prev = today;
  for (const date of sorted) {
    const diff =
      (new Date(prev).getTime() - new Date(date).getTime()) / (1000 * 60 * 60 * 24);
    if (diff <= 1) {
      streak++;
      if (streak > longest) longest = streak;
      if (date === today || prev === today) current = streak;
    } else {
      streak = 1;
    }
    prev = date;
  }
  return { current, longest };
}

analyticsRouter.get("/:id/streak", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = GetHabitStreakParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  const [habit] = await db
    .select()
    .from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));

  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const completions = await db
    .select()
    .from(completionsTable)
    .where(eq(completionsTable.habitId, params.data.id))
    .orderBy(desc(completionsTable.date));

  const dates = completions.map((c) => c.date);
  const { current, longest } = computeStreak(dates);

  const startDate = new Date(habit.startDate);
  const now = new Date();
  const daysSinceStart = Math.max(
    1,
    Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  return res.json({
    habitId: params.data.id,
    currentStreak: current,
    longestStreak: longest,
    totalCompletions: completions.length,
    completionRate: Math.min(1, completions.length / daysSinceStart),
    lastCompletedAt: completions[0]?.completedAt?.toISOString() ?? null,
  });
});

analyticsRouter.get("/:id/history", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = GetHabitHistoryParams.safeParse({ id: Number(req.params.id) });
  const query = GetHabitHistoryQueryParams.safeParse(req.query);
  if (!params.success) return res.status(400).json({ error: params.error.issues });
  if (!query.success) return res.status(400).json({ error: query.error.issues });

  const [habit] = await db
    .select()
    .from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));

  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const conditions = [eq(completionsTable.habitId, params.data.id)];
  if (query.data.startDate) conditions.push(gte(completionsTable.date, query.data.startDate));
  if (query.data.endDate) conditions.push(lte(completionsTable.date, query.data.endDate));

  const completions = await db
    .select()
    .from(completionsTable)
    .where(and(...conditions))
    .orderBy(desc(completionsTable.date));

  return res.json(
    completions.map((c) => ({
      ...c,
      completedAt: c.completedAt.toISOString(),
    }))
  );
});

export const dashboardRouter = Router();

dashboardRouter.get("/dashboard", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const today = new Date().toISOString().split("T")[0];
  const habits = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));
  const totalHabits = habits.length;
  const habitIds = habits.map((h) => h.id);

  const todayCompletions = habitIds.length > 0
    ? await db.select().from(completionsTable)
        .where(and(eq(completionsTable.date, today), inArray(completionsTable.habitId, habitIds)))
    : [];

  const completedToday = todayCompletions.length;
  const dailyProgress = totalHabits > 0 ? completedToday / totalHabits : 0;

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const weekStartStr = weekStart.toISOString().split("T")[0];

  const weekCompletions = habitIds.length > 0
    ? await db.select().from(completionsTable)
        .where(and(gte(completionsTable.date, weekStartStr), inArray(completionsTable.habitId, habitIds)))
    : [];

  const weeklySuccessRate = (() => {
    if (totalHabits === 0) return 0;
    const completionsByHabit = new Map<number, Set<string>>();
    for (const c of weekCompletions) {
      if (!completionsByHabit.has(c.habitId)) completionsByHabit.set(c.habitId, new Set());
      completionsByHabit.get(c.habitId)!.add(c.date);
    }
    const habitRates = habits.map((h) => {
      const daysActive = Math.min(7, Math.max(1,
        Math.ceil((new Date().getTime() - new Date(h.startDate ?? weekStartStr).getTime()) / 86400000) + 1
      ));
      const done = completionsByHabit.get(h.id)?.size ?? 0;
      return done / Math.min(daysActive, 7);
    });
    return habitRates.reduce((sum, r) => sum + r, 0) / habitRates.length;
  })();

  const monthStart = new Date();
  monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().split("T")[0];

  const monthCompletions = habitIds.length > 0
    ? await db.select().from(completionsTable)
        .where(and(gte(completionsTable.date, monthStartStr), inArray(completionsTable.habitId, habitIds)))
    : [];

  const daysInMonth = new Date().getDate();
  const maxMonthly = totalHabits * daysInMonth;
  const monthlySuccessRate = maxMonthly > 0 ? monthCompletions.length / maxMonthly : 0;

  const allCompletions = habitIds.length > 0
    ? await db.select({ date: completionsTable.date }).from(completionsTable)
        .where(inArray(completionsTable.habitId, habitIds))
        .orderBy(desc(completionsTable.date))
    : [];

  const allDates = allCompletions.map((c) => c.date);
  const { current: currentStreak } = computeStreak(allDates);

  const productivityScore = Math.round(
    (dailyProgress * 0.4 + weeklySuccessRate * 0.35 + monthlySuccessRate * 0.25) * 100
  );

  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  let topStreakHabit = null;
  if (habits.length > 0) {
    let maxStreak = 0;
    for (const habit of habits) {
      const comps = await db
        .select({ date: completionsTable.date })
        .from(completionsTable)
        .where(eq(completionsTable.habitId, habit.id));
      const { current } = computeStreak(comps.map((c) => c.date));
      if (current > maxStreak) {
        maxStreak = current;
        topStreakHabit = habit;
      }
    }
  }

  const recentActivity = habitIds.length > 0
    ? await db.select().from(completionsTable)
        .where(inArray(completionsTable.habitId, habitIds))
        .orderBy(desc(completionsTable.completedAt))
        .limit(10)
    : [];

  return res.json({
    totalHabits,
    completedToday,
    dailyProgress,
    weeklySuccessRate,
    monthlySuccessRate,
    currentStreak,
    productivityScore,
    motivationalQuote: quote,
    topStreakHabit: topStreakHabit
      ? {
          ...topStreakHabit,
          createdAt: topStreakHabit.createdAt.toISOString(),
          updatedAt: topStreakHabit.updatedAt.toISOString(),
        }
      : null,
    recentActivity: recentActivity.map((c) => ({
      ...c,
      completedAt: c.completedAt.toISOString(),
    })),
  });
});

export const heatmapRouter = Router();

heatmapRouter.get("/heatmap", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const query = GetHeatmapDataQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: query.error.issues });

  const year = query.data.year ?? new Date().getFullYear();
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;

  const habits = await db
    .select({ id: habitsTable.id })
    .from(habitsTable)
    .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));
  const total = habits.length;
  const habitIds = habits.map((h) => h.id);

  const completions = habitIds.length > 0
    ? await db.select({ date: completionsTable.date })
        .from(completionsTable)
        .where(and(
          gte(completionsTable.date, startDate),
          lte(completionsTable.date, endDate),
          inArray(completionsTable.habitId, habitIds)
        ))
    : [];

  const countsByDate = new Map<string, number>();
  for (const c of completions) {
    countsByDate.set(c.date, (countsByDate.get(c.date) ?? 0) + 1);
  }

  const result: { date: string; count: number; total: number; rate: number }[] = [];
  const d = new Date(startDate);
  const end = new Date(endDate);
  while (d <= end) {
    const dateStr = d.toISOString().split("T")[0];
    const count = countsByDate.get(dateStr) ?? 0;
    result.push({ date: dateStr, count, total, rate: total > 0 ? count / total : 0 });
    d.setDate(d.getDate() + 1);
  }

  return res.json(result);
});

export const weeklyRouter = Router();

weeklyRouter.get("/weekly", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const habits = await db
    .select({ id: habitsTable.id })
    .from(habitsTable)
    .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));
  const total = habits.length;
  const habitIds = habits.map((h) => h.id);

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const result = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const dayName = days[d.getDay()];

    const completions = habitIds.length > 0
      ? await db.select().from(completionsTable)
          .where(and(eq(completionsTable.date, dateStr), inArray(completionsTable.habitId, habitIds)))
      : [];

    result.push({
      day: dayName,
      completed: completions.length,
      total,
      rate: total > 0 ? completions.length / total : 0,
    });
  }

  return res.json(result);
});

export const monthlyRouter = Router();

monthlyRouter.get("/monthly", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const query = GetMonthlyStatsQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: query.error.issues });

  const now = new Date();
  const year = query.data.year ?? now.getFullYear();
  const month = query.data.month ?? now.getMonth() + 1;
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(year, month, 0).toISOString().split("T")[0];

  const habits = await db
    .select({ id: habitsTable.id })
    .from(habitsTable)
    .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));
  const total = habits.length;
  const habitIds = habits.map((h) => h.id);

  const completions = habitIds.length > 0
    ? await db.select({ date: completionsTable.date })
        .from(completionsTable)
        .where(and(
          gte(completionsTable.date, startDate),
          lte(completionsTable.date, endDate),
          inArray(completionsTable.habitId, habitIds)
        ))
    : [];

  const countsByDate = new Map<string, number>();
  for (const c of completions) {
    countsByDate.set(c.date, (countsByDate.get(c.date) ?? 0) + 1);
  }

  const result = [];
  const d = new Date(startDate);
  const end = new Date(endDate);
  while (d <= end) {
    const dateStr = d.toISOString().split("T")[0];
    const count = countsByDate.get(dateStr) ?? 0;
    result.push({ date: dateStr, completed: count, total, rate: total > 0 ? count / total : 0 });
    d.setDate(d.getDate() + 1);
  }

  return res.json(result);
});

export const yearReviewRouter = Router();

yearReviewRouter.get("/year-review", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const year = Number(req.query.year) || new Date().getFullYear() - 1;
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;

  const allHabits = await db.select().from(habitsTable)
    .where(eq(habitsTable.userId, userId));
  const habitIds = allHabits.map((h) => h.id);

  const yearCompletions = habitIds.length > 0
    ? await db.select().from(completionsTable)
        .where(and(
          gte(completionsTable.date, startDate),
          lte(completionsTable.date, endDate),
          inArray(completionsTable.habitId, habitIds)
        ))
    : [];

  if (yearCompletions.length === 0) {
    return res.json({
      year, totalCompletions: 0, activeDays: 0, perfectDays: 0,
      bestStreak: 0, avgDailyRate: 0, bestMonth: null, mostConsistentHabit: null,
      topCategory: null, monthlyBreakdown: [],
    });
  }

  const activeHabits = allHabits.filter((h) => h.startDate <= endDate);
  const habitCount = activeHabits.length || 1;

  const countsByDate = new Map<string, number>();
  for (const c of yearCompletions) {
    countsByDate.set(c.date, (countsByDate.get(c.date) ?? 0) + 1);
  }

  const activeDays = countsByDate.size;
  let perfectDays = 0;
  for (const [, count] of countsByDate) {
    if (count >= habitCount) perfectDays++;
  }

  const sortedDates = [...countsByDate.keys()].sort();
  let bestStreak = 0, streak = 0;
  let prevDate: string | null = null;
  for (const d of sortedDates) {
    if (prevDate) {
      const diff = (new Date(d).getTime() - new Date(prevDate).getTime()) / (1000 * 60 * 60 * 24);
      streak = diff === 1 ? streak + 1 : 1;
    } else {
      streak = 1;
    }
    if (streak > bestStreak) bestStreak = streak;
    prevDate = d;
  }

  const totalDaysInYear = (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24) + 1;
  const avgDailyRate = habitCount > 0 ? yearCompletions.length / (totalDaysInYear * habitCount) : 0;

  const monthTotals = new Map<number, number>();
  for (const c of yearCompletions) {
    const m = parseInt(c.date.split("-")[1], 10);
    monthTotals.set(m, (monthTotals.get(m) ?? 0) + 1);
  }
  const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let bestMonth: { name: string; count: number } | null = null;
  for (const [m, count] of monthTotals) {
    if (!bestMonth || count > bestMonth.count) bestMonth = { name: MONTH_NAMES[m - 1], count };
  }

  const monthlyBreakdown = MONTH_NAMES.map((name, i) => {
    const m = i + 1;
    const daysInMonth = new Date(year, m, 0).getDate();
    const count = monthTotals.get(m) ?? 0;
    return { month: name, count, rate: Math.min(1, count / (daysInMonth * habitCount)) };
  });

  let mostConsistentHabit: { name: string; color: string; rate: number; completions: number } | null = null;
  for (const habit of activeHabits) {
    const habitComps = yearCompletions.filter((c) => c.habitId === habit.id);
    const rate = habitComps.length / totalDaysInYear;
    if (!mostConsistentHabit || rate > mostConsistentHabit.rate) {
      mostConsistentHabit = { name: habit.name, color: habit.color, rate: Math.min(1, rate), completions: habitComps.length };
    }
  }

  const catTotals = new Map<string, number>();
  for (const habit of activeHabits) {
    const habitComps = yearCompletions.filter((c) => c.habitId === habit.id).length;
    catTotals.set(habit.category, (catTotals.get(habit.category) ?? 0) + habitComps);
  }
  let topCategory: { name: string; count: number } | null = null;
  for (const [name, count] of catTotals) {
    if (!topCategory || count > topCategory.count) topCategory = { name, count };
  }

  return res.json({
    year, totalCompletions: yearCompletions.length, activeDays, perfectDays, bestStreak,
    avgDailyRate: Math.min(1, avgDailyRate), bestMonth, mostConsistentHabit, topCategory, monthlyBreakdown,
  });
});

export const categoryBreakdownRouter = Router();

categoryBreakdownRouter.get("/category-breakdown", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const habits = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));

  const categories = ["Fitness", "Study", "Health", "Mindset", "Finance", "Custom"];
  const result = [];

  for (const category of categories) {
    const categoryHabits = habits.filter((h) => h.category === category);
    if (categoryHabits.length === 0) continue;

    const ids = categoryHabits.map((h) => h.id);
    let totalCompletions = 0;

    for (const id of ids) {
      const comps = await db.select().from(completionsTable).where(eq(completionsTable.habitId, id));
      totalCompletions += comps.length;
    }

    const totalPossible =
      categoryHabits.length *
      Math.max(1, Math.ceil(
        (new Date().getTime() - new Date(categoryHabits[0].startDate).getTime()) / (1000 * 60 * 60 * 24)
      ));

    result.push({
      category,
      habitCount: categoryHabits.length,
      completionRate: Math.min(1, totalCompletions / totalPossible),
      totalCompletions,
    });
  }

  return res.json(result);
});
