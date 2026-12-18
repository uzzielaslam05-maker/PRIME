import { Router } from "express";
import { db } from "@workspace/db";
import { completionsTable, habitsTable } from "@workspace/db";
import { eq, gte, desc, and, inArray } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

// Defaults to Replit's model name; set AI_TEXT_MODEL to the model id your
// OpenAI-compatible provider (e.g. OpenRouter) expects.
const AI_TEXT_MODEL = process.env.AI_TEXT_MODEL ?? "gpt-5-mini";

export const aiInsightsRouter = Router();

aiInsightsRouter.get("/insights", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  try {
    const habits = await db.select().from(habitsTable)
      .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));

    const habitIds = habits.map((h) => h.id);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoff = thirtyDaysAgo.toISOString().split("T")[0];

    const completions = habitIds.length > 0
      ? await db.select().from(completionsTable)
          .where(and(gte(completionsTable.date, cutoff), inArray(completionsTable.habitId, habitIds)))
          .orderBy(desc(completionsTable.date))
      : [];

    if (habits.length === 0) {
      return res.json({
        insights: [{ type: "tip", text: "Add your first habit to start tracking your progress." }],
        generatedAt: new Date().toISOString(),
      });
    }

    const habitStats = habits.map((h) => {
      const hCompletions = completions.filter((c) => c.habitId === h.id);
      const uniqueDays = new Set(hCompletions.map((c) => c.date)).size;
      const rate = Math.round((uniqueDays / 30) * 100);
      const sortedDates = [...new Set(hCompletions.map((c) => c.date))].sort().reverse();
      let streak = 0;
      let prev = new Date().toISOString().split("T")[0];
      for (const d of sortedDates) {
        const diff = (new Date(prev).getTime() - new Date(d).getTime()) / 86400000;
        if (diff <= 1) { streak++; prev = d; } else break;
      }
      return { name: h.name, category: h.category, frequency: h.frequency, completionRate: rate, currentStreak: streak, totalCompletions: uniqueDays };
    });

    const today = new Date().toISOString().split("T")[0];
    const completedToday = new Set(completions.filter((c) => c.date === today).map((c) => c.habitId));
    const todayCount = habits.filter((h) => completedToday.has(h.id)).length;

    const prompt = `You are a personal productivity coach for a habit tracking app called PRIME. Analyze this user's habit data and generate 3 concise, highly personalized insights.

Habits (last 30 days):
${habitStats.map(h => `- ${h.name} (${h.category}): ${h.completionRate}% completion rate, ${h.currentStreak}d streak, ${h.totalCompletions} days completed`).join("\n")}

Today: ${todayCount}/${habits.length} habits completed.

Rules:
- Be specific, mention actual habit names
- Be motivating but honest — call out weak spots diplomatically
- Each insight ≤ 20 words
- Return exactly 3 insights as a JSON array: [{"type": "success"|"warning"|"tip", "text": "..."}]
- Types: "success" (doing well), "warning" (needs attention), "tip" (actionable advice)
- No markdown, no explanation, just the raw JSON array`;

    const response = await openai.chat.completions.create({
      model: AI_TEXT_MODEL,
      max_completion_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.choices[0]?.message?.content ?? "[]";
    let insights: { type: string; text: string }[] = [];
    try {
      const match = raw.match(/\[[\s\S]*\]/);
      insights = match ? JSON.parse(match[0]) : [];
    } catch {
      insights = [{ type: "tip", text: "Keep building your streak — consistency compounds." }];
    }

    res.json({ insights, generatedAt: new Date().toISOString() });
  } catch (err) {
    req.log.error(err, "AI insights failed");
    res.json({
      insights: [
        { type: "tip", text: "Consistency is the secret ingredient to lasting change." },
        { type: "success", text: "Every habit you track is a vote for the person you're becoming." },
      ],
      generatedAt: new Date().toISOString(),
    });
  }
});

aiInsightsRouter.get("/coach/briefing", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  try {
    const habits = await db.select().from(habitsTable)
      .where(and(eq(habitsTable.isActive, true), eq(habitsTable.userId, userId)));

    if (habits.length === 0) {
      return res.json({
        focus: "Add your first habit to start getting personalized coaching.",
        atRisk: [], encouragement: "Every expert was once a beginner.",
        patterns: [], advice: null, needsRescue: false, rescuePlan: null,
        generatedAt: new Date().toISOString(),
      });
    }

    const habitIds = habits.map((h) => h.id);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weekCutoff = sevenDaysAgo.toISOString().split("T")[0];
    const today = new Date().toISOString().split("T")[0];

    const completions = await db.select().from(completionsTable)
      .where(and(gte(completionsTable.date, weekCutoff), inArray(completionsTable.habitId, habitIds)))
      .orderBy(desc(completionsTable.date));

    const habitStats = habits.map((h) => {
      const hC = completions.filter((c) => c.habitId === h.id);
      const days7 = new Set(hC.map((c) => c.date)).size;
      const doneToday = hC.some((c) => c.date === today);
      const sorted = [...new Set(hC.map((c) => c.date))].sort().reverse();
      let streak = 0; let prev = today;
      for (const d of sorted) {
        const diff = (new Date(prev).getTime() - new Date(d).getTime()) / 86400000;
        if (diff <= 1) { streak++; prev = d; } else break;
      }
      return { name: h.name, rate7: Math.round((days7 / 7) * 100), streak, doneToday };
    });

    const doneCount = habitStats.filter((h) => h.doneToday).length;
    const failing = habitStats.filter((h) => h.rate7 < 40).length;
    const needsRescue = failing >= Math.ceil(habits.length / 2);

    const prompt = `You are a personal performance coach for a habit tracking app called PRIME. Analyze this user's habit data and generate 5 coaching items.

Habits this week:
${habitStats.map((h) => `- ${h.name}: ${h.rate7}% completion, ${h.streak}-day streak, ${h.doneToday ? "done today" : "not yet today"}`).join("\n")}

Today: ${doneCount}/${habits.length} habits completed.${needsRescue ? " User is struggling this week." : ""}

Rules:
- Mention actual habit names
- Each text under 25 words
- Return exactly 5 items as a JSON array: [{"type": "focus"|"encouragement"|"pattern_good"|"pattern_bad"|"advice", "text": "..."}]
- No markdown, no explanation, just the raw JSON array`;

    const response = await openai.chat.completions.create({
      model: AI_TEXT_MODEL,
      max_completion_tokens: 3000,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.choices[0]?.message?.content ?? "[]";
    let items: { type: string; text: string }[] = [];
    try {
      const match = raw.match(/\[[\s\S]*\]/);
      items = match ? JSON.parse(match[0]) : [];
    } catch {
      items = [];
    }

    const getItem = (type: string) => items.find((i) => i?.type === type)?.text ?? null;

    res.json({
      focus: getItem("focus") ?? "Stay consistent — today's habits build tomorrow's identity.",
      atRisk: [],
      encouragement: getItem("encouragement") ?? "You're building something great, one day at a time.",
      patterns: [
        { type: "positive", text: getItem("pattern_good") ?? "Your commitment to tracking shows real dedication." },
        { type: "negative", text: getItem("pattern_bad") ?? "Some habits need more consistent attention." },
      ],
      advice: getItem("advice"),
      needsRescue,
      rescuePlan: null,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error(err, "AI coach briefing failed");
    res.json({
      focus: "Focus on your most important habit right now.",
      atRisk: [], encouragement: "Every day you show up is a win.",
      patterns: [], advice: null, needsRescue: false, rescuePlan: null,
      generatedAt: new Date().toISOString(),
    });
  }
});

aiInsightsRouter.post("/coach/goal-builder", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });

  try {
    const { goal } = req.body as { goal?: string };
    if (!goal?.trim()) return res.status(400).json({ error: "Goal is required" });

    const prompt = `You are an expert habit coach for a habit tracking app called PRIME. The user wants to achieve: "${goal.trim()}"

Rules:
- Create 3-4 habits as a JSON array
- Each item: {"name": "specific action", "category": "Fitness|Study|Health|Mindset|Finance|Custom", "frequency": "daily|weekly", "description": "why it helps", "timeOfDay": "Morning|Afternoon|Evening|Anytime", "duration": "15 min"}
- Make names ultra-specific (e.g. "Do 20 push-ups" not "Exercise")
- No markdown, no explanation, just the raw JSON array`;

    const response = await openai.chat.completions.create({
      model: AI_TEXT_MODEL,
      max_completion_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.choices[0]?.message?.content ?? "[]";
    let habits: Record<string, unknown>[] = [];
    try {
      const match = raw.match(/\[[\s\S]*\]/);
      habits = match ? JSON.parse(match[0]) : [];
    } catch {
      habits = [];
    }

    res.json({
      planTitle: `Your ${goal.trim()} Plan`,
      habits: habits.map((h) => ({
        name: h.name ?? "New Habit",
        category: h.category ?? "Custom",
        frequency: h.frequency ?? "daily",
        targetCount: 1,
        description: h.description ?? "",
        timeOfDay: h.timeOfDay ?? "Anytime",
        duration: h.duration ?? "15 min",
      })),
      insight: "Consistent small actions compound into remarkable results.",
    });
  } catch (err) {
    req.log.error(err, "AI goal builder failed");
    res.status(500).json({ error: "Failed to generate plan. Please try again." });
  }
});
