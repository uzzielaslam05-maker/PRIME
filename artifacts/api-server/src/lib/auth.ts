import * as client from "openid-client";
import crypto from "crypto";
import { type Request, type Response } from "express";
import { db, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { AuthUser } from "@workspace/api-zod";

// Generic OIDC config. Defaults keep working on Replit, but every value can
// be overridden so the same code works with any OIDC provider (Google, etc.).
export const ISSUER_URL = process.env.ISSUER_URL ?? "https://replit.com/oidc";
export const OAUTH_CLIENT_ID = process.env.OAUTH_CLIENT_ID ?? process.env.REPL_ID!;
export const OAUTH_CLIENT_SECRET = process.env.OAUTH_CLIENT_SECRET;
export const OAUTH_SCOPE =
  process.env.OAUTH_SCOPE ?? "openid email profile offline_access";
export const OAUTH_PROMPT = process.env.OAUTH_PROMPT ?? "login consent";
// Google only returns a refresh_token when access_type=offline is requested.
export const OAUTH_ACCESS_TYPE = process.env.OAUTH_ACCESS_TYPE;
// The public URL users visit (e.g. https://prime.vercel.app). Used to build
// the OAuth callback URL so it doesn't depend on proxy headers.
export const PUBLIC_ORIGIN = process.env.PUBLIC_ORIGIN?.replace(/\/$/, "");
export const SESSION_COOKIE = "sid";
export const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

export interface SessionData {
  user: AuthUser;
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
}

let oidcConfig: client.Configuration | null = null;

export async function getOidcConfig(): Promise<client.Configuration> {
  if (!oidcConfig) {
    oidcConfig = await client.discovery(
      new URL(ISSUER_URL),
      OAUTH_CLIENT_ID,
      OAUTH_CLIENT_SECRET ? { client_secret: OAUTH_CLIENT_SECRET } : undefined,
    );
  }
  return oidcConfig;
}

/** Google (and some others) don't advertise RP-initiated logout; callers
 * should just clear the local session in that case. */
export function hasEndSessionEndpoint(config: client.Configuration): boolean {
  return Boolean(config.serverMetadata().end_session_endpoint);
}

export async function createSession(data: SessionData): Promise<string> {
  const sid = crypto.randomBytes(32).toString("hex");
  await db.insert(sessionsTable).values({
    sid,
    sess: data as unknown as Record<string, unknown>,
    expire: new Date(Date.now() + SESSION_TTL),
  });
  return sid;
}

export async function getSession(sid: string): Promise<SessionData | null> {
  const [row] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.sid, sid));

  if (!row || row.expire < new Date()) {
    if (row) await deleteSession(sid);
    return null;
  }

  return row.sess as unknown as SessionData;
}

export async function updateSession(
  sid: string,
  data: SessionData,
): Promise<void> {
  await db
    .update(sessionsTable)
    .set({
      sess: data as unknown as Record<string, unknown>,
      expire: new Date(Date.now() + SESSION_TTL),
    })
    .where(eq(sessionsTable.sid, sid));
}

export async function deleteSession(sid: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
}

export async function clearSession(
  res: Response,
  sid?: string,
): Promise<void> {
  if (sid) await deleteSession(sid);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export function getSessionId(req: Request): string | undefined {
  const authHeader = req.headers["authorization"];
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return req.cookies?.[SESSION_COOKIE];
}
