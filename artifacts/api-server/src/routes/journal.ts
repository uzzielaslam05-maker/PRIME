import { Router } from "express";
import { db } from "@workspace/db";
import { journalTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  ListJournalEntriesQueryParams,
  CreateJournalEntryBody,
  GetJournalEntryParams,
  UpdateJournalEntryParams,
  UpdateJournalEntryBody,
  DeleteJournalEntryParams,
} from "@workspace/api-zod";

export const journalRouter = Router();

journalRouter.get("/", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const query = ListJournalEntriesQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: query.error.issues });

  const limit = query.data.limit ?? 20;
  const offset = query.data.offset ?? 0;

  const entries = await db
    .select()
    .from(journalTable)
    .where(eq(journalTable.userId, userId))
    .orderBy(desc(journalTable.date))
    .limit(limit)
    .offset(offset);

  return res.json(
    entries.map((e) => ({
      ...e,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    }))
  );
});

journalRouter.post("/", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const body = CreateJournalEntryBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.issues });

  const [entry] = await db
    .insert(journalTable)
    .values({
      userId,
      date: body.data.date,
      mood: body.data.mood ?? null,
      reflection: body.data.reflection ?? null,
      gratitude: body.data.gratitude ?? null,
      wins: body.data.wins ?? null,
      blockers: body.data.blockers ?? null,
    })
    .onConflictDoUpdate({
      target: [journalTable.userId, journalTable.date],
      set: {
        mood: body.data.mood ?? null,
        reflection: body.data.reflection ?? null,
        gratitude: body.data.gratitude ?? null,
        wins: body.data.wins ?? null,
        blockers: body.data.blockers ?? null,
        updatedAt: new Date(),
      },
    })
    .returning();

  return res.status(201).json({
    ...entry,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  });
});

journalRouter.get("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = GetJournalEntryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  const [entry] = await db
    .select()
    .from(journalTable)
    .where(and(eq(journalTable.id, params.data.id), eq(journalTable.userId, userId)));

  if (!entry) return res.status(404).json({ error: "Journal entry not found" });

  return res.json({
    ...entry,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  });
});

journalRouter.put("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = UpdateJournalEntryParams.safeParse({ id: Number(req.params.id) });
  const body = UpdateJournalEntryBody.safeParse(req.body);
  if (!params.success) return res.status(400).json({ error: params.error.issues });
  if (!body.success) return res.status(400).json({ error: body.error.issues });

  const [entry] = await db
    .update(journalTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(and(eq(journalTable.id, params.data.id), eq(journalTable.userId, userId)))
    .returning();

  if (!entry) return res.status(404).json({ error: "Journal entry not found" });

  return res.json({
    ...entry,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  });
});

journalRouter.delete("/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  const userId = req.user.id;

  const params = DeleteJournalEntryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error.issues });

  await db.delete(journalTable)
    .where(and(eq(journalTable.id, params.data.id), eq(journalTable.userId, userId)));
  return res.json({ success: true });
});
