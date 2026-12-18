import { Router } from "express";
import { db } from "@workspace/db";
import { habitsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListHabitsQueryParams,
  CreateHabitBody,
  GetHabitParams,
  UpdateHabitParams,
  UpdateHabitBody,
  DeleteHabitParams,
} from "@workspace/api-zod";

export const habitsRouter = Router();

habitsRouter.get("/", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const query = ListHabitsQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: query.error.issues });

  const { category, frequency } = query.data;

  const conditions = [eq(habitsTable.userId, userId)];
  if (category) conditions.push(eq(habitsTable.category, category));
  if (frequency) conditions.push(eq(habitsTable.frequency, frequency));

  const habits = await db
    .select()
    .from(habitsTable)
    .where(and(...conditions))
    .orderBy(habitsTable.createdAt);

  return res.json(
    habits.map((h) => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
      updatedAt: h.updatedAt.toISOString(),
    }))
  );
});

habitsRouter.post("/", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const body = CreateHabitBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.issues });

  const [habit] = await db
    .insert(habitsTable)
    .values({
      userId,
      name: body.data.name,
      description: body.data.description ?? null,
      category: body.data.category,
      icon: body.data.icon,
      color: body.data.color,
      frequency: body.data.frequency,
      targetCount: body.data.targetCount ?? 1,
      reminderTime: body.data.reminderTime ?? null,
      notes: body.data.notes ?? null,
      startDate: body.data.startDate,
      specificDays: body.data.specificDays ?? null,
      customInterval: body.data.customInterval ?? null,
      isActive: true,
    })
    .returning();

  return res.status(201).json({
    ...habit,
    createdAt: habit.createdAt.toISOString(),
    updatedAt: habit.updatedAt.toISOString(),
  });
});

habitsRouter.get("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = GetHabitParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  const [habit] = await db
    .select()
    .from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));

  if (!habit) return res.status(404).json({ error: "Habit not found" });

  return res.json({
    ...habit,
    createdAt: habit.createdAt.toISOString(),
    updatedAt: habit.updatedAt.toISOString(),
  });
});

habitsRouter.put("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = UpdateHabitParams.safeParse({ id: Number(req.params.id) });
  const body = UpdateHabitBody.safeParse(req.body);
  if (!params.success) return res.status(400).json({ error: params.error.issues });
  if (!body.success) return res.status(400).json({ error: body.error.issues });

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  const d = body.data;
  if (d.name !== undefined) updateData.name = d.name;
  if (d.description !== undefined) updateData.description = d.description;
  if (d.category !== undefined) updateData.category = d.category;
  if (d.icon !== undefined) updateData.icon = d.icon;
  if (d.color !== undefined) updateData.color = d.color;
  if (d.frequency !== undefined) updateData.frequency = d.frequency;
  if (d.targetCount !== undefined) updateData.targetCount = d.targetCount;
  if (d.reminderTime !== undefined) updateData.reminderTime = d.reminderTime;
  if (d.notes !== undefined) updateData.notes = d.notes;
  if (d.specificDays !== undefined) updateData.specificDays = d.specificDays;
  if (d.customInterval !== undefined) updateData.customInterval = d.customInterval;
  if (d.isActive !== undefined) updateData.isActive = d.isActive;

  const [habit] = await db
    .update(habitsTable)
    .set(updateData)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)))
    .returning();

  if (!habit) return res.status(404).json({ error: "Habit not found" });

  return res.json({
    ...habit,
    createdAt: habit.createdAt.toISOString(),
    updatedAt: habit.updatedAt.toISOString(),
  });
});

habitsRouter.delete("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = DeleteHabitParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  await db.delete(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));
  return res.json({ success: true });
});
