import { and, count, desc, eq, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { cedicoinLedger, evidence, InsertUser, notifications, reportBookmarks, rideOffers, rideRequests, routeSignals, signalCorroborations, users } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { storageGetSignedUrl, storagePut } from "./storage";
import { canCorroborateSignal, isSupportedEvidenceMime } from "../shared/safety";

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

export async function getMemberProfile(id: number) {
  const profile = await getUserById(id);
  const db = await getDb();
  if (!profile || !db) return profile ? { ...profile, routeHistoryCount: 0, verifiedReports: [] } : undefined;
  const history = await db.select({ total: count(routeSignals.id) }).from(routeSignals).where(eq(routeSignals.reporterId, id));
  const verifiedReports = await db.select({ id: routeSignals.id, title: routeSignals.title, category: routeSignals.category, routeName: routeSignals.routeName, reviewStatus: routeSignals.reviewStatus, corroborationCount: routeSignals.corroborationCount, createdAt: routeSignals.createdAt }).from(routeSignals).where(and(eq(routeSignals.reporterId, id), eq(routeSignals.reviewStatus, "verified"))).orderBy(desc(routeSignals.createdAt)).limit(20);
  return { ...profile, routeHistoryCount: Number(history[0]?.total ?? 0), verifiedReports };
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listVisibleSignals(limit = 20, category?: "traffic" | "danger_area" | "road_condition" | "checkpoint_concern" | "route_tip", sort: "newest" | "corroborated" | "trusted" = "newest", search?: string) {
  const db = await getDb();
  if (!db) return [];
  const base = [eq(routeSignals.visibility, "community_after_review"), eq(routeSignals.reviewStatus, "verified")];
  if (category) base.push(eq(routeSignals.category, category));
  const term = search?.trim();
  if (term) { const pattern = `%${term.toLowerCase()}%`; base.push(or(sql`lower(${routeSignals.title}) like ${pattern}`, sql`lower(${routeSignals.routeName}) like ${pattern}`, sql`lower(${routeSignals.description}) like ${pattern}`)!); }
  const ordering = sort === "trusted" ? [desc(routeSignals.corroborationCount), desc(routeSignals.createdAt)] : sort === "corroborated" ? [desc(routeSignals.corroborationCount)] : [desc(routeSignals.createdAt)];
  return db.select().from(routeSignals).where(and(...base)).orderBy(...ordering).limit(limit);
}

export async function listSaferRoutes(limit = 6) {
  const db = await getDb();
  if (!db) return [];
  const signals = await db.select({ id: routeSignals.id, title: routeSignals.title, routeName: routeSignals.routeName, description: routeSignals.description, corroborationCount: routeSignals.corroborationCount, createdAt: routeSignals.createdAt }).from(routeSignals).where(and(eq(routeSignals.category, "route_tip"), eq(routeSignals.visibility, "community_after_review"), eq(routeSignals.reviewStatus, "verified"))).orderBy(desc(routeSignals.corroborationCount), desc(routeSignals.createdAt)).limit(limit);
  return signals.map((signal, index) => ({ id: signal.id, name: signal.routeName || signal.title, meta: signal.description || "Verified community corridor", status: "clear" as const, confidence: Math.min(99, 75 + signal.corroborationCount * 4), color: (["emerald", "sky", "amber"] as const)[index % 3] }));
}

export async function createRouteSignal(input: typeof routeSignals.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(routeSignals).values({ ...input, visibility: input.category === "checkpoint_concern" ? "review_only" : (input.visibility ?? "review_only"), reviewStatus: input.category === "checkpoint_concern" ? "restricted" : "pending" });
  return { id: result[0].insertId };
}

export async function uploadEvidence(input: { signalId: number; uploaderId: number; filename: string; mimeType: string; base64: string; visibility: "private" | "review_only" | "community_after_review" }) {
  if (!isSupportedEvidenceMime(input.mimeType)) throw new Error("Unsupported evidence type. Use MP4, WebM, MOV, JPG, PNG, or WebP.");
  const bytes = Buffer.from(input.base64, "base64");
  if (bytes.byteLength > 8 * 1024 * 1024) throw new Error("Evidence file exceeds the 8 MB MVP limit");
  const stored = await storagePut(`evidence/${input.uploaderId}/${input.filename}`, bytes, input.mimeType);
  return addEvidence({ signalId: input.signalId, uploaderId: input.uploaderId, fileKey: stored.key, fileUrl: stored.url, mimeType: input.mimeType, visibility: input.visibility, consentConfirmed: true });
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
    const signalRows = await tx.select({ reporterId: routeSignals.reporterId, reviewStatus: routeSignals.reviewStatus }).from(routeSignals).where(eq(routeSignals.id, signalId)).limit(1);
    const signal = signalRows[0];
    if (!signal) throw new Error("Signal not found");
    if (!canCorroborateSignal(signal.reporterId, userId, signal.reviewStatus)) throw new Error(signal.reporterId === userId ? "You cannot verify your own report" : "This report is not eligible for community verification");
    const existing = await tx.select({ id: signalCorroborations.id }).from(signalCorroborations).where(and(eq(signalCorroborations.signalId, signalId), eq(signalCorroborations.userId, userId))).limit(1);
    if (existing.length > 0) return { added: false };
    await tx.insert(signalCorroborations).values({ signalId, userId });
    await tx.update(routeSignals).set({ corroborationCount: sql`${routeSignals.corroborationCount} + 1`, reviewStatus: "corroborating" }).where(eq(routeSignals.id, signalId));
    await tx.insert(cedicoinLedger).values({ userId: signal.reporterId, amount: 80, reason: "corroborated_report", referenceId: signalId, note: "Community verification reward for an approved report" });
    return { added: true, rewardedUserId: signal.reporterId, reward: 80 };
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

export async function listMyRideActivity(userId: number) {
  const db = await getDb();
  if (!db) return { requests: [], offers: [], incomingOffers: [] };
  const requests = await db.select({ id: rideRequests.id, origin: rideRequests.origin, destination: rideRequests.destination, departureWindow: rideRequests.departureWindow, etaMinutes: rideRequests.etaMinutes, status: rideRequests.status, createdAt: rideRequests.createdAt }).from(rideRequests).where(eq(rideRequests.passengerId, userId)).orderBy(desc(rideRequests.createdAt)).limit(20);
  const offers = await db.select({ id: rideOffers.id, requestId: rideOffers.requestId, seatsAvailable: rideOffers.seatsAvailable, status: rideOffers.status, createdAt: rideOffers.createdAt }).from(rideOffers).where(eq(rideOffers.driverId, userId)).orderBy(desc(rideOffers.createdAt)).limit(20);
  const incomingOffers = await db.select({ id: rideOffers.id, requestId: rideOffers.requestId, seatsAvailable: rideOffers.seatsAvailable, status: rideOffers.status, createdAt: rideOffers.createdAt }).from(rideOffers).innerJoin(rideRequests, eq(rideOffers.requestId, rideRequests.id)).where(eq(rideRequests.passengerId, userId)).orderBy(desc(rideOffers.createdAt)).limit(20);
  return { requests, offers, incomingOffers };
}

export async function listOpenRideRequests(limit = 25) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: rideRequests.id, origin: rideRequests.origin, destination: rideRequests.destination, departureWindow: rideRequests.departureWindow, etaMinutes: rideRequests.etaMinutes, status: rideRequests.status, createdAt: rideRequests.createdAt }).from(rideRequests).where(eq(rideRequests.status, "open")).orderBy(desc(rideRequests.createdAt)).limit(limit);
}

export async function updateRideRequestStatus(requestId: number, passengerId: number, status: "matched" | "cancelled" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const request = (await db.select({ id: rideRequests.id }).from(rideRequests).where(and(eq(rideRequests.id, requestId), eq(rideRequests.passengerId, passengerId))).limit(1))[0];
  if (!request) throw new Error("Ride request not found");
  await db.update(rideRequests).set({ status }).where(and(eq(rideRequests.id, requestId), eq(rideRequests.passengerId, passengerId)));
  if (status === "matched") await createNotification({ userId: passengerId, type: "ride_accepted", title: "Your ride request was matched", body: "A compatible verified ride has been matched to your recurring route. Open Ride together to review the next step.", referenceId: requestId });
  return { requestId, status };
}

export async function updateRideOfferStatus(offerId: number, driverId: number, status: "accepted" | "declined" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({ requestId: rideOffers.requestId }).from(rideOffers).where(and(eq(rideOffers.id, offerId), eq(rideOffers.driverId, driverId))).limit(1);
  const offer = rows[0];
  if (!offer) throw new Error("Ride offer not found");
  await db.update(rideOffers).set({ status }).where(and(eq(rideOffers.id, offerId), eq(rideOffers.driverId, driverId)));
  if (status === "accepted") {
    await db.update(rideRequests).set({ status: "matched" }).where(and(eq(rideRequests.id, offer.requestId), eq(rideRequests.status, "open")));
    const request = (await db.select({ passengerId: rideRequests.passengerId }).from(rideRequests).where(eq(rideRequests.id, offer.requestId)).limit(1))[0];
    if (request) await createNotification({ userId: request.passengerId, type: "ride_accepted", title: "Your ride request was accepted", body: "A verified motorist accepted your recurring route request. Open Ride together to review the next step.", referenceId: offerId });
  }
  return { offerId, status };
}

export async function acceptRideOffer(offerId: number, passengerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const offer = (await db.select({ id: rideOffers.id, requestId: rideOffers.requestId, status: rideOffers.status }).from(rideOffers).innerJoin(rideRequests, eq(rideOffers.requestId, rideRequests.id)).where(and(eq(rideOffers.id, offerId), eq(rideRequests.passengerId, passengerId))).limit(1))[0];
  if (!offer) throw new Error("Ride offer not found");
  if (offer.status !== "offered") throw new Error("This ride offer is no longer available");
  await db.update(rideOffers).set({ status: "accepted" }).where(and(eq(rideOffers.id, offerId), eq(rideOffers.status, "offered")));
  await db.update(rideRequests).set({ status: "matched" }).where(and(eq(rideRequests.id, offer.requestId), eq(rideRequests.passengerId, passengerId), eq(rideRequests.status, "open")));
  return { offerId, status: "accepted" as const };
}

export async function createRideOffer(input: typeof rideOffers.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const request = (await db.select({ id: rideRequests.id, passengerId: rideRequests.passengerId, status: rideRequests.status }).from(rideRequests).where(eq(rideRequests.id, input.requestId)).limit(1))[0];
  if (!request || request.status !== "open") throw new Error("This ride request is no longer open");
  if (request.passengerId === input.driverId) throw new Error("You cannot offer a ride to your own request");
  const driver = (await db.select({ verificationStatus: users.verificationStatus }).from(users).where(eq(users.id, input.driverId)).limit(1))[0];
  if (driver?.verificationStatus !== "verified") throw new Error("Only verified members can offer rides");
  const existing = await db.select({ id: rideOffers.id }).from(rideOffers).where(and(eq(rideOffers.requestId, input.requestId), eq(rideOffers.driverId, input.driverId))).limit(1);
  if (existing.length) throw new Error("You already offered a seat for this request");
  const result = await db.insert(rideOffers).values(input);
  return { id: result[0].insertId };
}

export async function createNotification(input: typeof notifications.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(notifications).values(input);
  return { id: result[0].insertId };
}

export async function listNotifications(userId: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
}

export async function markNotificationRead(notificationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
  return { notificationId, read: true };
}

export async function approveSignal(signalId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({ reporterId: routeSignals.reporterId }).from(routeSignals).where(eq(routeSignals.id, signalId)).limit(1);
  const signal = rows[0];
  if (!signal) throw new Error("Signal not found");
  await db.update(routeSignals).set({ reviewStatus: "verified", visibility: "community_after_review" }).where(eq(routeSignals.id, signalId));
  await db.insert(cedicoinLedger).values({ userId: signal.reporterId, amount: 120, reason: "approved_mapping", referenceId: signalId, note: "Approved route mapping contribution" });
  await createNotification({ userId: signal.reporterId, type: "report_verified", title: "Your route report was verified", body: "Your community road report passed review and is now helping other travellers. Your Cedicoin reward has been recorded.", referenceId: signalId });
  return { signalId, reviewStatus: "verified" as const, reward: 120 };
}

export async function getVerifiedReportDetail(signalId: number, viewerId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const signal = (await db.select().from(routeSignals).where(and(eq(routeSignals.id, signalId), eq(routeSignals.reviewStatus, "verified"), or(eq(routeSignals.reporterId, viewerId), eq(routeSignals.visibility, "community_after_review")))).limit(1))[0];
  if (!signal) return undefined;
  const reportEvidence = await db.select({ id: evidence.id, fileKey: evidence.fileKey, mimeType: evidence.mimeType, visibility: evidence.visibility, consentConfirmed: evidence.consentConfirmed }).from(evidence).where(eq(evidence.signalId, signalId)).limit(10);
  const visibleEvidence = await Promise.all(reportEvidence.filter((item) => item.consentConfirmed && (item.visibility === "community_after_review" || signal.reporterId === viewerId)).map(async (item) => ({ id: item.id, mimeType: item.mimeType, visibility: item.visibility, fileUrl: await storageGetSignedUrl(item.fileKey) })));
  return { id: signal.id, title: signal.title, category: signal.category, latitude: signal.latitude, longitude: signal.longitude, routeName: signal.routeName, description: signal.description, reviewStatus: signal.reviewStatus, corroborationCount: signal.corroborationCount, createdAt: signal.createdAt, evidence: visibleEvidence };
}

export async function listMyBookmarks(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: reportBookmarks.id, signalId: routeSignals.id, title: routeSignals.title, category: routeSignals.category, routeName: routeSignals.routeName, corroborationCount: routeSignals.corroborationCount, createdAt: reportBookmarks.createdAt }).from(reportBookmarks).innerJoin(routeSignals, eq(reportBookmarks.signalId, routeSignals.id)).where(and(eq(reportBookmarks.userId, userId), eq(routeSignals.visibility, "community_after_review"), eq(routeSignals.reviewStatus, "verified"))).orderBy(desc(reportBookmarks.createdAt)).limit(50);
}

export async function addBookmark(userId: number, signalId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const signal = (await db.select({ id: routeSignals.id }).from(routeSignals).where(and(eq(routeSignals.id, signalId), eq(routeSignals.visibility, "community_after_review"), eq(routeSignals.reviewStatus, "verified"))).limit(1))[0];
  if (!signal) throw new Error("Only verified community reports can be bookmarked");
  await db.insert(reportBookmarks).values({ userId, signalId }).onDuplicateKeyUpdate({ set: { signalId } });
  return { signalId, saved: true as const };
}

export async function removeBookmark(userId: number, signalId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(reportBookmarks).where(and(eq(reportBookmarks.userId, userId), eq(reportBookmarks.signalId, signalId)));
  return { signalId, saved: false as const };
}

export async function getRewardHistory(userId: number, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: cedicoinLedger.id, amount: cedicoinLedger.amount, reason: cedicoinLedger.reason, note: cedicoinLedger.note, createdAt: cedicoinLedger.createdAt }).from(cedicoinLedger).where(eq(cedicoinLedger.userId, userId)).orderBy(desc(cedicoinLedger.createdAt)).limit(limit);
}

export async function completeRideAndReward(offerId: number, driverId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const offers = await tx.select().from(rideOffers).where(and(eq(rideOffers.id, offerId), eq(rideOffers.driverId, driverId))).limit(1);
    const offer = offers[0];
    if (!offer) throw new Error("Ride offer not found");
    const requests = await tx.select().from(rideRequests).where(eq(rideRequests.id, offer.requestId)).limit(1);
    const request = requests[0];
    if (!request) throw new Error("Ride request not found");
    await tx.update(rideOffers).set({ status: "completed" }).where(eq(rideOffers.id, offerId));
    await tx.update(rideRequests).set({ status: "completed" }).where(eq(rideRequests.id, request.id));
    await tx.insert(cedicoinLedger).values([{ userId: driverId, amount: 60, reason: "completed_ride", referenceId: offerId, note: "Completed a verified ride offer" }, { userId: request.passengerId, amount: 30, reason: "completed_ride", referenceId: request.id, note: "Completed a verified ride request" }]);
    return { offerId, requestId: request.id, status: "completed" as const };
  });
}

export async function getCedicoinBalance(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ total: sql<number>`coalesce(sum(${cedicoinLedger.amount}), 0)` }).from(cedicoinLedger).where(eq(cedicoinLedger.userId, userId));
  return Number(result[0]?.total ?? 0);
}
