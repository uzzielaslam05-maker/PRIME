import { Router } from "express";
import { db } from "@workspace/db";
import {
  completionsTable,
  habitsTable,
  achievementsEarnedTable,
  journalTable,
} from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";

export const gamificationRouter = Router();

interface TierDef {
  id: string;
  name: string;
  description: string;
  xp: number;
  threshold: number;
  category: string;
  stat: StatKey;
}

type StatKey =
  | "currentStreak"
  | "totalCompletions"
  | "habitCount"
  | "perfectDays"
  | "journalCount"
  | "categoryCount";

interface Stats {
  currentStreak: number;
  totalCompletions: number;
  habitCount: number;
  perfectDays: number;
  journalCount: number;
  categoryCount: number;
}

const BASE_STREAK_TIERS = [
  { threshold: 3,   name: "Ignition",        description: "3-day streak — the fire starts here",          xp: 100 },
  { threshold: 7,   name: "Momentum",        description: "7 consecutive days — one full week",            xp: 250 },
  { threshold: 14,  name: "Locked In",       description: "14 days straight — two weeks of discipline",    xp: 450 },
  { threshold: 21,  name: "Three Week Rule", description: "21 days — when habits truly form",              xp: 700 },
  { threshold: 30,  name: "Monthly Grind",   description: "30-day streak — a complete month",              xp: 1100 },
  { threshold: 60,  name: "Two Month Force", description: "60-day streak — you don't quit",               xp: 2000 },
  { threshold: 90,  name: "Quarter Strong",  description: "90 days — a full quarter committed",            xp: 3200 },
  { threshold: 150, name: "Relentless",      description: "150-day streak — nothing stops you",           xp: 5000 },
  { threshold: 200, name: "Iron Will",       description: "200 consecutive days — elite territory",        xp: 7000 },
  { threshold: 365, name: "Full Year",       description: "365-day streak — an entire year of showing up", xp: 12000 },
  { threshold: 500, name: "Beyond a Year",   description: "500-day streak — legendary status",            xp: 18000 },
  { threshold: 730, name: "Two Year Titan",  description: "730 days — two full years of fire",            xp: 30000 },
  { threshold: 1000, name: "Millennial",     description: "1,000 days — pure, undeniable legend",         xp: 55000 },
];

const BASE_COMPLETION_TIERS = [
  { threshold: 5,    name: "First Five",        description: "Log 5 habit completions",                      xp: 50 },
  { threshold: 10,   name: "Getting Started",   description: "Log 10 completions — you mean business",       xp: 100 },
  { threshold: 25,   name: "Finding Rhythm",    description: "25 completions — the groove is setting in",    xp: 175 },
  { threshold: 50,   name: "Fifty Done",        description: "50 completions — halfway to a century",        xp: 300 },
  { threshold: 100,  name: "Centurion",         description: "100 completions — a true milestone",           xp: 600 },
  { threshold: 250,  name: "Quarter Thousand",  description: "250 completions — consistent grinder",         xp: 1200 },
  { threshold: 500,  name: "Five Hundred",      description: "500 completions — relentless executor",        xp: 2500 },
  { threshold: 1000, name: "Four Digits",       description: "1,000 completions — four-digit club",          xp: 5000 },
  { threshold: 2500, name: "Two Five Zero Zero", description: "2,500 completions — machine-like precision", xp: 10000 },
  { threshold: 5000, name: "Five Thousand",     description: "5,000 completions — elite logger",             xp: 20000 },
];

const BASE_HABIT_TIERS = [
  { threshold: 1,  name: "First Steps",     description: "Create your first habit",                         xp: 50 },
  { threshold: 3,  name: "Building Stack",  description: "3 habits — a real system is forming",             xp: 100 },
  { threshold: 5,  name: "Habit Architect", description: "5 habits — you're designing your life",           xp: 200 },
  { threshold: 8,  name: "Stack Builder",   description: "8 habits — serious commitment",                   xp: 350 },
  { threshold: 10, name: "Ten Pillars",     description: "10 habits — a comprehensive system",              xp: 500 },
  { threshold: 15, name: "System Master",   description: "15 habits — your lifestyle is intentional",       xp: 800 },
  { threshold: 20, name: "Full Blueprint",  description: "20 habits — a complete life design",              xp: 1200 },
];

const BASE_PERFECT_DAY_TIERS = [
  { threshold: 1,  name: "Perfection Begins",  description: "Complete every habit in a single day",         xp: 150 },
  { threshold: 3,  name: "Hat Trick",           description: "3 perfect days — the trifecta",               xp: 300 },
  { threshold: 7,  name: "Perfect Week",        description: "7 perfect days total — zero misses",          xp: 600 },
  { threshold: 14, name: "Two Perfect Weeks",   description: "14 perfect days — elite execution",           xp: 1000 },
  { threshold: 30, name: "Perfect Month",       description: "30 perfect days — flawless",                  xp: 2000 },
  { threshold: 60, name: "Sixty Flawless",      description: "60 perfect days — exceptional",               xp: 4000 },
  { threshold: 100, name: "Perfection 100",     description: "100 perfect days — top 0.1% territory",       xp: 8000 },
  { threshold: 200, name: "Double Hundred",     description: "200 perfect days — virtually untouchable",    xp: 16000 },
  { threshold: 365, name: "Perfect Year",       description: "365 perfect days — an entire year, zero gaps", xp: 35000 },
];

const BASE_JOURNAL_TIERS = [
  { threshold: 1,   name: "Inner Voice",       description: "Write your first journal entry",               xp: 50 },
  { threshold: 5,   name: "Five Reflections",  description: "5 journal entries — reflection is a habit",   xp: 125 },
  { threshold: 10,  name: "Ten Deep",          description: "10 entries — digging into your mind",          xp: 250 },
  { threshold: 25,  name: "Quarter Century",   description: "25 entries — serious self-awareness",          xp: 500 },
  { threshold: 50,  name: "Fifty Thoughts",    description: "50 journal entries — half a century",          xp: 900 },
  { threshold: 100, name: "Centurion Journal", description: "100 entries — deeply reflective mind",         xp: 1800 },
  { threshold: 200, name: "Deep Thinker",      description: "200 entries — profound self-knowledge",        xp: 3500 },
  { threshold: 365, name: "Year in Words",     description: "365 entries — a full year of reflection",      xp: 8000 },
  { threshold: 500, name: "Five Hundred Pages", description: "500 entries — you know yourself deeply",      xp: 14000 },
];

const BASE_DIVERSITY_TIERS = [
  { threshold: 2, name: "Double Up",       description: "Habits in 2 different categories",                 xp: 75 },
  { threshold: 3, name: "Renaissance",     description: "Habits across 3 categories — well-rounded",       xp: 175 },
  { threshold: 4, name: "Four Pillars",    description: "4 categories — attacking life from all angles",    xp: 300 },
  { threshold: 5, name: "Five Elements",   description: "5 categories — a complete life system",            xp: 500 },
  { threshold: 6, name: "Total System",    description: "All 6 categories — ultimate life architect",       xp: 800 },
];

function extendLadder(
  baseTiers: Array<{ threshold: number; name: string; description: string; xp: number }>,
  stat: number,
  extraCount: number,
  category: string,
  statKey: StatKey,
  namePattern: (n: number) => string,
  descPattern: (n: number) => string,
  xpPattern: (lastXp: number, lastThreshold: number) => number,
  thresholdPattern: (last: number) => number,
): TierDef[] {
  const tiers = [...baseTiers];

  while (true) {
    const last = tiers[tiers.length - 1];
    const tiersAhead = tiers.filter((t) => t.threshold > stat).length;
    if (tiersAhead >= extraCount && last.threshold > stat) break;
    if (tiers.length > 200) break;

    const nextThreshold = thresholdPattern(last.threshold);
    tiers.push({
      threshold: nextThreshold,
      name: namePattern(nextThreshold),
      description: descPattern(nextThreshold),
      xp: xpPattern(last.xp, last.threshold),
    });
  }

  return tiers.map((t) => ({
    id: `${category.toLowerCase()}_${t.threshold}`,
    name: t.name,
    description: t.description,
    xp: t.xp,
    threshold: t.threshold,
    category,
    stat: statKey,
  }));
}

function buildAllTiers(stats: Stats): TierDef[] {
  const SHOW_AHEAD = 3;

  const streakTiers = extendLadder(
    BASE_STREAK_TIERS, stats.currentStreak, SHOW_AHEAD, "Streaks", "currentStreak",
    (n) => `${n}-Day Streak`,
    (n) => `${n}-day streak — transcendent discipline`,
    (lastXp) => Math.round(lastXp * 1.6),
    (last) => {
      const mult = last < 100 ? 1.5 : last < 500 ? 1.4 : 1.3;
      const raw = last * mult;
      const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
      return Math.round(raw / mag) * mag;
    },
  );

  const completionTiers = extendLadder(
    BASE_COMPLETION_TIERS, stats.totalCompletions, SHOW_AHEAD, "Completions", "totalCompletions",
    (n) => `${n.toLocaleString()} Done`,
    (n) => `Log ${n.toLocaleString()} total completions`,
    (lastXp) => Math.round(lastXp * 1.8),
    (last) => {
      const mag = Math.pow(10, Math.floor(Math.log10(last * 2)) - 1);
      return Math.round((last * 2) / mag) * mag;
    },
  );

  const habitTiers = extendLadder(
    BASE_HABIT_TIERS, stats.habitCount, SHOW_AHEAD, "Habits", "habitCount",
    (n) => `${n} Habits`,
    (n) => `Maintain ${n} active habits simultaneously`,
    (lastXp) => Math.round(lastXp * 1.5),
    (last) => last + 5,
  );

  const perfectDayTiers = extendLadder(
    BASE_PERFECT_DAY_TIERS, stats.perfectDays, SHOW_AHEAD, "Perfect Days", "perfectDays",
    (n) => `${n} Perfect Days`,
    (n) => `${n} days with every habit completed`,
    (lastXp) => Math.round(lastXp * 2),
    (last) => {
      const mag = Math.pow(10, Math.floor(Math.log10(last * 1.5)) - 1);
      return Math.round((last * 1.5) / mag) * mag;
    },
  );

  const journalTiers = extendLadder(
    BASE_JOURNAL_TIERS, stats.journalCount, SHOW_AHEAD, "Journal", "journalCount",
    (n) => `${n} Entries`,
    (n) => `Write ${n} journal entries`,
    (lastXp) => Math.round(lastXp * 1.6),
    (last) => {
      const mag = Math.pow(10, Math.floor(Math.log10(last * 1.5)) - 1);
      return Math.round((last * 1.5) / mag) * mag;
    },
  );

  const diversityTiers = extendLadder(
    BASE_DIVERSITY_TIERS, stats.categoryCount, SHOW_AHEAD, "Diversity", "categoryCount",
    (n) => `${n} Categories`,
    (n) => `Have habits in ${n} different categories`,
    (lastXp) => Math.round(lastXp * 1.4),
    (last) => last + 1,
  );

  return [
    ...streakTiers,
    ...completionTiers,
    ...habitTiers,
    ...perfectDayTiers,
    ...journalTiers,
    ...diversityTiers,
  ];
}

const RANK_LADDER: Array<{ minLevel: number; name: string }> = [
  { minLevel: 1,    name: "Beginner" },
  { minLevel: 5,    name: "Focused" },
  { minLevel: 12,   name: "Warrior" },
  { minLevel: 25,   name: "Elite" },
  { minLevel: 50,   name: "Legend" },
  { minLevel: 75,   name: "Mythic" },
  { minLevel: 100,  name: "Transcendent" },
  { minLevel: 150,  name: "Immortal" },
  { minLevel: 200,  name: "Divine" },
  { minLevel: 300,  name: "Celestial" },
  { minLevel: 500,  name: "Cosmic" },
  { minLevel: 750,  name: "Eternal" },
  { minLevel: 1000, name: "Infinite" },
];

const PRESTIGE_NUMERALS = [
  "I","II","III","IV","V","VI","VII","VIII","IX","X",
  "XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX",
];

function computeRank(level: number): string {
  if (level >= 1000) {
    const prestigeIndex = Math.floor((level - 1000) / 500);
    const numeral = prestigeIndex < PRESTIGE_NUMERALS.length
      ? PRESTIGE_NUMERALS[prestigeIndex]
      : `${prestigeIndex + 1}`;
    return `Prestige ${numeral}`;
  }
  let rank = RANK_LADDER[0].name;
  for (const { minLevel, name } of RANK_LADDER) {
    if (level >= minLevel) rank = name;
    else break;
  }
  return rank;
}

function computeGlobalStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const unique = [...new Set(dates)].sort().reverse();
  const today = new Date().toISOString().split("T")[0];
  let streak = 0;
  let prev = today;

  for (const date of unique) {
    const diff =
      (new Date(prev + "T00:00:00Z").getTime() - new Date(date + "T00:00:00Z").getTime()) /
      (1000 * 60 * 60 * 24);
    if (diff <= 1) {
      streak++;
      prev = date;
    } else {
      break;
    }
  }
  return streak;
}

async function computeStats(userId: string): Promise<Stats> {
  const [habits, journalEntries] = await Promise.all([
    db.select().from(habitsTable).where(eq(habitsTable.userId, userId)),
    db.select().from(journalTable).where(eq(journalTable.userId, userId)),
  ]);

  const habitIds = habits.map((h) => h.id);
  const completions = habitIds.length > 0
    ? await db.select().from(completionsTable).where(inArray(completionsTable.habitId, habitIds))
    : [];

  const allDates = completions.map((c) => c.date);
  const currentStreak = computeGlobalStreak(allDates);

  const activeHabitIds = habits.filter((h) => h.isActive).map((h) => h.id);
  const completionsByDate = new Map<string, Set<number>>();
  for (const c of completions) {
    if (!completionsByDate.has(c.date)) completionsByDate.set(c.date, new Set());
    completionsByDate.get(c.date)!.add(c.habitId);
  }
  let perfectDays = 0;
  if (activeHabitIds.length > 0) {
    for (const [, ids] of completionsByDate) {
      if (activeHabitIds.every((id) => ids.has(id))) perfectDays++;
    }
  }

  const categories = new Set(habits.map((h) => h.category));

  return {
    currentStreak,
    totalCompletions: completions.length,
    habitCount: habits.length,
    perfectDays,
    journalCount: journalEntries.length,
    categoryCount: categories.size,
  };
}

async function computeXP(userId: string, allTiers: TierDef[]): Promise<{ xp: number; level: number; earnedIds: string[] }> {
  const earned = await db.select().from(achievementsEarnedTable)
    .where(eq(achievementsEarnedTable.userId, userId));
  const earnedIds = earned.map((e) => e.achievementId);
  const tierMap = new Map(allTiers.map((t) => [t.id, t.xp]));
  const xp = earnedIds.reduce((sum, id) => sum + (tierMap.get(id) ?? 0), 0);
  const level = Math.max(1, Math.floor(xp / 200) + 1);
  return { xp, level, earnedIds };
}

async function checkAndGrant(userId: string, stats: Stats, allTiers: TierDef[]): Promise<void> {
  const earned = await db.select().from(achievementsEarnedTable)
    .where(eq(achievementsEarnedTable.userId, userId));
  const earnedSet = new Set(earned.map((e) => e.achievementId));

  const statOf = (key: StatKey) => stats[key];

  for (const tier of allTiers) {
    if (!earnedSet.has(tier.id) && statOf(tier.stat) >= tier.threshold) {
      await db.insert(achievementsEarnedTable)
        .values({ achievementId: tier.id, userId })
        .onConflictDoNothing();
    }
  }
}

function filterVisible(
  allTiers: TierDef[],
  earnedIds: string[],
  stats: Stats,
): Array<TierDef & { unlocked: boolean; unlockedAt: string | null; progress: number; nextTarget: number }> {
  const earnedSet = new Set(earnedIds);
  const UPCOMING_TO_SHOW = 3;

  const categories = [...new Set(allTiers.map((t) => t.category))];
  const visible: TierDef[] = [];

  for (const cat of categories) {
    const catTiers = allTiers
      .filter((t) => t.category === cat)
      .sort((a, b) => a.threshold - b.threshold);
    const unlocked = catTiers.filter((t) => earnedSet.has(t.id));
    const locked = catTiers.filter((t) => !earnedSet.has(t.id));
    visible.push(...unlocked, ...locked.slice(0, UPCOMING_TO_SHOW));
  }

  return visible.map((t) => {
    const statVal = stats[t.stat];
    const unlocked = earnedSet.has(t.id);
    const catTiers = allTiers
      .filter((c) => c.category === t.category && c.stat === t.stat)
      .sort((a, b) => a.threshold - b.threshold);
    const idx = catTiers.findIndex((c) => c.id === t.id);
    const prevThreshold = idx > 0 ? catTiers[idx - 1].threshold : 0;
    const progress = unlocked
      ? 1
      : Math.min(1, Math.max(0, (statVal - prevThreshold) / (t.threshold - prevThreshold)));

    return {
      ...t,
      unlocked,
      unlockedAt: null,
      progress,
      nextTarget: t.threshold,
      xpReward: t.xp,
    };
  });
}

gamificationRouter.get("/profile", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const stats = await computeStats(userId);
  const allTiers = buildAllTiers(stats);
  await checkAndGrant(userId, stats, allTiers);
  const { xp, level, earnedIds } = await computeXP(userId, allTiers);

  const rank = computeRank(level);
  const xpInLevel = xp - (level - 1) * 200;
  const xpToNextLevel = 200 - xpInLevel;

  const earned = await db.select().from(achievementsEarnedTable)
    .where(eq(achievementsEarnedTable.userId, userId));
  const earnedSet = new Set(earned.map((e) => e.achievementId));
  const visible = filterVisible(allTiers, [...earnedSet], stats);

  return res.json({
    xp,
    level,
    rank,
    xpToNextLevel: Math.max(0, xpToNextLevel),
    xpInLevel,
    xpPerLevel: 200,
    totalAchievements: visible.length,
    unlockedAchievements: earnedIds.length,
    stats,
  });
});

gamificationRouter.get("/achievements", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const stats = await computeStats(userId);
  const allTiers = buildAllTiers(stats);
  await checkAndGrant(userId, stats, allTiers);

  const earned = await db.select().from(achievementsEarnedTable)
    .where(eq(achievementsEarnedTable.userId, userId));
  const earnedSet = new Set(earned.map((e) => e.achievementId));
  const earnedDateMap = new Map(earned.map((e) => [e.achievementId, e.unlockedAt?.toISOString() ?? null]));

  const visible = filterVisible(allTiers, [...earnedSet], stats);

  return res.json(
    visible.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      xpReward: t.xp,
      category: t.category,
      threshold: t.threshold,
      stat: t.stat,
      unlocked: t.unlocked,
      unlockedAt: t.unlocked ? (earnedDateMap.get(t.id) ?? null) : null,
      progress: t.progress,
      nextTarget: t.threshold,
      currentValue: stats[t.stat as StatKey],
    }))
  );
});
