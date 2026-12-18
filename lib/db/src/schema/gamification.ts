import { pgTable, serial, text, integer, timestamp, varchar, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const userProfileTable = pgTable("user_profile", {
  id: serial("id").primaryKey(),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const achievementsEarnedTable = pgTable("achievements_earned", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  achievementId: text("achievement_id").notNull(),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
}, (table) => [
  unique("achievements_user_achievement_unique").on(table.userId, table.achievementId),
]);

export type UserProfile = typeof userProfileTable.$inferSelect;
export type AchievementEarned = typeof achievementsEarnedTable.$inferSelect;
