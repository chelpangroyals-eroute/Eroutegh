import { boolean, int, mysqlEnum, mysqlTable, text, timestamp, unique, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  verificationStatus: mysqlEnum("verificationStatus", ["unverified", "pending", "verified"]).default("unverified").notNull(),
  contributionLevel: int("contributionLevel").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const routeSignals = mysqlTable("routeSignals", {
  id: int("id").autoincrement().primaryKey(),
  reporterId: int("reporterId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  category: mysqlEnum("category", ["traffic", "danger_area", "road_condition", "checkpoint_concern", "route_tip"]).notNull(),
  latitude: varchar("latitude", { length: 32 }).notNull(),
  longitude: varchar("longitude", { length: 32 }).notNull(),
  routeName: varchar("routeName", { length: 160 }),
  description: text("description"),
  consentToLocation: boolean("consentToLocation").default(false).notNull(),
  visibility: mysqlEnum("visibility", ["private", "review_only", "community_after_review"]).default("review_only").notNull(),
  reviewStatus: mysqlEnum("reviewStatus", ["pending", "corroborating", "verified", "rejected", "restricted"]).default("pending").notNull(),
  corroborationCount: int("corroborationCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const signalCorroborations = mysqlTable("signalCorroborations", {
  id: int("id").autoincrement().primaryKey(),
  signalId: int("signalId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const evidence = mysqlTable("evidence", {
  id: int("id").autoincrement().primaryKey(),
  signalId: int("signalId").notNull(),
  uploaderId: int("uploaderId").notNull(),
  fileKey: varchar("fileKey", { length: 255 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  mimeType: varchar("mimeType", { length: 120 }).notNull(),
  visibility: mysqlEnum("visibility", ["private", "review_only", "community_after_review"]).default("review_only").notNull(),
  consentConfirmed: boolean("consentConfirmed").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const reportBookmarks = mysqlTable("reportBookmarks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  signalId: int("signalId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({ uniqueUserSignal: unique().on(table.userId, table.signalId) }));

export const cedicoinLedger = mysqlTable("cedicoinLedger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  amount: int("amount").notNull(),
  reason: mysqlEnum("reason", ["approved_mapping", "corroborated_report", "completed_ride", "admin_adjustment"]).notNull(),
  referenceId: int("referenceId"),
  note: varchar("note", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const rideRequests = mysqlTable("rideRequests", {
  id: int("id").autoincrement().primaryKey(),
  passengerId: int("passengerId").notNull(),
  origin: varchar("origin", { length: 160 }).notNull(),
  destination: varchar("destination", { length: 160 }).notNull(),
  departureWindow: varchar("departureWindow", { length: 80 }).notNull(),
  etaMinutes: int("etaMinutes"),
  status: mysqlEnum("status", ["open", "matched", "cancelled", "completed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["ride_accepted", "report_verified"]).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  body: text("body").notNull(),
  referenceId: int("referenceId"),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const rideOffers = mysqlTable("rideOffers", {
  id: int("id").autoincrement().primaryKey(),
  driverId: int("driverId").notNull(),
  requestId: int("requestId").notNull(),
  seatsAvailable: int("seatsAvailable").default(1).notNull(),
  status: mysqlEnum("status", ["offered", "accepted", "declined", "completed"]).default("offered").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type RouteSignal = typeof routeSignals.$inferSelect;
export type CedicoinEntry = typeof cedicoinLedger.$inferSelect;
