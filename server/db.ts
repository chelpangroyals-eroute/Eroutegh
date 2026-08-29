import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { cedicoinLedger, InsertUser, routeSignals, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listVisibleSignals(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(routeSignals).where(and(eq(routeSignals.visibility, "community_after_review"), eq(routeSignals.reviewStatus, "verified"))).orderBy(desc(routeSignals.createdAt)).limit(limit);
}

export async function createRouteSignal(input: typeof routeSignals.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(routeSignals).values({ ...input, visibility: input.category === "checkpoint_concern" ? "review_only" : (input.visibility ?? "review_only"), reviewStatus: input.category === "checkpoint_concern" ? "restricted" : "pending" });
  return { id: result[0].insertId };
}

export async function getCedicoinBalance(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ total: sql<number>`coalesce(sum(${cedicoinLedger.amount}), 0)` }).from(cedicoinLedger).where(eq(cedicoinLedger.userId, userId));
  return Number(result[0]?.total ?? 0);
}
