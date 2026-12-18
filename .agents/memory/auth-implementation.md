---
name: Auth implementation
description: How Replit OIDC auth is wired into the Prime habit tracker; key decisions and gotchas.
---

## Stack
- openid-client v6 functional API (not class-based)
- Session stored in PostgreSQL `sessions` table via custom session helpers in `artifacts/api-server/src/lib/auth.ts`
- Auth middleware at `artifacts/api-server/src/middlewares/authMiddleware.ts` — sets `req.user` and `req.isAuthenticated()`
- Auth routes at `artifacts/api-server/src/routes/auth.ts` — /login, /callback, /logout, /mobile-auth/*
- Frontend hook at `lib/replit-auth-web/src/use-auth.ts` — calls /api/auth/user, exports `useAuth()`

## Database schema
- `usersTable` and `sessionsTable` in `lib/db/src/schema/auth.ts`
- `userId` added as nullable varchar FK (→ users.id ON DELETE CASCADE) to: habitsTable, journalTable, achievementsEarnedTable
- `journalTable` unique constraint changed from `(date)` to composite `(userId, date)` — named `journal_user_date_unique`
- `achievementsEarnedTable` unique constraint changed from `(achievementId)` to composite `(userId, achievementId)` — named `achievements_user_achievement_unique`
- `completionsTable` has NO userId column — access user completions via JOIN/inArray on user's habit IDs

## Application layer
- All API routes return 401 if `!req.isAuthenticated()`
- All DB queries filter by `eq(table.userId, req.user.id)`
- Completions filtered via `inArray(completionsTable.habitId, habitIds)` where habitIds = user's habit IDs
- Journal upsert uses `target: [journalTable.userId, journalTable.date]`
- Gamification: `computeStats(userId)`, `computeXP(userId, allTiers)`, `checkAndGrant(userId, stats, allTiers)`

## Frontend
- `AuthGate` component in App.tsx wraps all routes — shows LoadingScreen or LoginScreen when not authenticated
- `useAuth()` from `@workspace/replit-auth-web` used in layout.tsx for user display + logout button
- App name: Prime (renamed from Forma); storageKey: "prime-theme"

**Why nullable userId:** Adding NOT NULL to existing tables with data would fail the schema push. Nullable allows push without truncating; app layer always sets/filters by userId for new data.
