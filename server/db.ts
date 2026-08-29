import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { cedicoinLedger, evidence, InsertUser, rideOffers, rideRequests, routeSignals, signalCorroborations, users } from "../drizzle/schema";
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

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select({ id: users.id, name: users.name, verificationStatus: users.verificationStatus, contributionLevel: users.contributionLevel, createdAt: users.createdAt }).from(users).where(eq(users.id, id)).limit(1);
  return result[0];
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

export async function addEvidence(input: typeof evidence.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (!input.consentConfirmed) throw new Error("Evidence consent is required");
  const result = await db.insert(evidence).values({ ...input, visibility: input.visibility ?? "review_only" });
  return { id: result[0].insertId };
}

export async function corroborateSignal(signalId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const existing = await tx.select({ id: signalCorroborations.id }).from(signalCorroborations).where(and(eq(signalCorroborations.signalId, signalId), eq(signalCorroborations.userId, userId))).limit(1);
    if (existing.length > 0) return { added: false };
    await tx.insert(signalCorroborations).values({ signalId, userId });
    await tx.update(routeSignals).set({ corroborationCount: sql`${routeSignals.corroborationCount} + 1`, reviewStatus: "corroborating" }).where(eq(routeSignals.id, signalId));
    await tx.insert(cedicoinLedger).values({ userId, amount: 80, reason: "corroborated_report", referenceId: signalId, note: "Corroborated a community safety signal" });
    return { added: true };
  });
}

export async function issueReward(userId: number, amount: number, reason: "approved_mapping" | "corroborated_report" | "completed_ride", referenceId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(cedicoinLedger).values({ userId, amount, reason, referenceId, note: "Approved community contribution" });
  return { amount, reason };
}

export async function createRideRequest(input: typeof rideRequests.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(rideRequests).values(input);
  return { id: result[0].insertId };
}

export async function listOpenRideRequests(limit = 25) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: rideRequests.id, origin: rideRequests.origin, destination: rideRequests.destination, departureWindow: rideRequests.departureWindow, etaMinutes: rideRequests.etaMinutes, status: rideRequests.status, createdAt: rideRequests.createdAt }).from(rideRequests).where(eq(rideRequests.status, "open")).orderBy(desc(rideRequests.createdAt)).limit(limit);
}

export async function updateRideRequestStatus(requestId: number, passengerId: number, status: "matched" | "cancelled" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(rideRequests).set({ status }).where(and(eq(rideRequests.id, requestId), eq(rideRequests.passengerId, passengerId)));
  return { requestId, status };
}

export async function updateRideOfferStatus(offerId: number, driverId: number, status: "accepted" | "declined" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(rideOffers).set({ status }).where(and(eq(rideOffers.id, offerId), eq(rideOffers.driverId, driverId)));
  return { offerId, status };
}

export async function createRideOffer(input: typeof rideOffers.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(rideOffers).values(input);
  return { id: result[0].insertId };
}

export async function getCedicoinBalance(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ total: sql<number>`coalesce(sum(${cedicoinLedger.amount}), 0)` }).from(cedicoinLedger).where(eq(cedicoinLedger.userId, userId));
  return Number(result[0]?.total ?? 0);
}
