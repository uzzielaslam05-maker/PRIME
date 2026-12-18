import { Router } from "express";
import { db } from "@workspace/db";
import { completionsTable, habitsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import {
  CompleteHabitParams,
  CompleteHabitBody,
  UncompleteHabitParams,
} from "@workspace/api-zod";

export const completionsRouter = Router({ mergeParams: true });

completionsRouter.post("/complete", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = CompleteHabitParams.safeParse({ id: Number(req.params.id) });
  const body = CompleteHabitBody.safeParse(req.body);
  if (!params.success) return res.status(400).json({ error: params.error.issues });
  if (!body.success) return res.status(400).json({ error: body.error.issues });

  const [habit] = await db
    .select()
    .from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const [existing] = await db
    .select()
    .from(completionsTable)
    .where(
      and(
        eq(completionsTable.habitId, params.data.id),
        eq(completionsTable.date, body.data.date)
      )
    );

  if (existing) {
    const [updated] = await db
      .update(completionsTable)
      .set({ count: (existing.count || 0) + (body.data.count ?? 1) })
      .where(eq(completionsTable.id, existing.id))
      .returning();
    return res.status(201).json({
      ...updated,
      completedAt: updated.completedAt.toISOString(),
    });
  }

  const [completion] = await db
    .insert(completionsTable)
    .values({
      habitId: params.data.id,
      date: body.data.date,
      count: body.data.count ?? 1,
      notes: body.data.notes ?? null,
    })
    .returning();

  return res.status(201).json({
    ...completion,
    completedAt: completion.completedAt.toISOString(),
  });
});

completionsRouter.post("/uncomplete", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = UncompleteHabitParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  const [habit] = await db
    .select()
    .from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const today = new Date().toISOString().split("T")[0];
  await db
    .delete(completionsTable)
    .where(
      and(
        eq(completionsTable.habitId, params.data.id),
        eq(completionsTable.date, today)
      )
    );

  return res.json({ success: true });
});

export const todayCompletionsRouter = Router();

todayCompletionsRouter.get("/today", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const today = new Date().toISOString().split("T")[0];
  const userHabits = await db
    .select({ id: habitsTable.id })
    .from(habitsTable)
    .where(eq(habitsTable.userId, userId));

  const habitIds = userHabits.map((h) => h.id);
  if (habitIds.length === 0) return res.json([]);

  const completions = await db
    .select()
    .from(completionsTable)
    .where(and(eq(completionsTable.date, today), inArray(completionsTable.habitId, habitIds)));

  return res.json(
    completions.map((c) => ({
      ...c,
      completedAt: c.completedAt.toISOString(),
    }))
  );
});
