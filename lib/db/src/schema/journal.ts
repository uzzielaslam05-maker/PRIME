import { pgTable, serial, text, integer, timestamp, varchar, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const journalTable = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  mood: integer("mood"),
  reflection: text("reflection"),
  gratitude: text("gratitude"),
  wins: text("wins"),
  blockers: text("blockers"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  unique("journal_user_date_unique").on(table.userId, table.date),
]);

export const insertJournalSchema = createInsertSchema(journalTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertJournal = z.infer<typeof insertJournalSchema>;
export type JournalEntry = typeof journalTable.$inferSelect;
