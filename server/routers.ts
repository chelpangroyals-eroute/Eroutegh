import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { acceptRideOffer, addEvidence, approveSignal, corroborateSignal, createRideOffer, createRideRequest, createRouteSignal, completeRideAndReward, getCedicoinBalance, getMemberProfile, getRewardHistory, getVerifiedReportDetail, listMyBookmarks, addBookmark, removeBookmark, issueReward, listNotifications, listMyRideActivity, listSaferRoutes, markNotificationRead, listOpenRideRequests, listVisibleSignals, updateRideOfferStatus, updateRideRequestStatus, uploadEvidence } from "./db";

const signalCategory = z.enum(["traffic", "danger_area", "road_condition", "checkpoint_concern", "route_tip"]);

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  safety: router({
    visibleSignals: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(20), category: signalCategory.optional(), sort: z.enum(["newest", "corroborated", "trusted"]).default("newest"), search: z.string().trim().max(100).optional() }).optional()).query(({ input }) => listVisibleSignals(input?.limit ?? 20, input?.category, input?.sort ?? "newest", input?.search)),
    submitSignal: protectedProcedure.input(z.object({
      title: z.string().min(4).max(180), category: signalCategory,
      latitude: z.string().min(1).max(32), longitude: z.string().min(1).max(32),
      routeName: z.string().max(160).optional(), description: z.string().max(2000).optional(),
      consentToLocation: z.boolean(), visibility: z.enum(["private", "review_only", "community_after_review"]).default("review_only"),
    })).mutation(({ ctx, input }) => createRouteSignal({ ...input, reporterId: ctx.user.id })),
    corroborate: protectedProcedure.input(z.object({ signalId: z.number().int().positive() })).mutation(({ ctx, input }) => corroborateSignal(input.signalId, ctx.user.id)),
    addEvidence: protectedProcedure.input(z.object({ signalId: z.number().int().positive(), fileKey: z.string().min(1).max(255), fileUrl: z.string().url(), mimeType: z.string().min(1).max(120), visibility: z.enum(["private", "review_only", "community_after_review"]).default("review_only"), consentConfirmed: z.literal(true) })).mutation(({ ctx, input }) => addEvidence({ ...input, uploaderId: ctx.user.id })),
    uploadEvidence: protectedProcedure.input(z.object({ signalId: z.number().int().positive(), filename: z.string().min(1).max(160), mimeType: z.string().min(1).max(120), base64: z.string().min(1).max(12000000), visibility: z.enum(["private", "review_only", "community_after_review"]).default("review_only") })).mutation(({ ctx, input }) => uploadEvidence({ ...input, uploaderId: ctx.user.id })),
    approve: adminProcedure.input(z.object({ signalId: z.number().int().positive() })).mutation(({ input }) => approveSignal(input.signalId)),
  }),
  routes: router({
    safer: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(12).default(6) }).optional()).query(({ input }) => listSaferRoutes(input?.limit ?? 6)),
  }),
  notifications: router({
    list: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(30) }).optional()).query(({ ctx, input }) => listNotifications(ctx.user.id, input?.limit ?? 30)),
    markRead: protectedProcedure.input(z.object({ notificationId: z.number().int().positive() })).mutation(({ ctx, input }) => markNotificationRead(input.notificationId, ctx.user.id)),
  }),
  rewards: router({
    balance: protectedProcedure.query(({ ctx }) => getCedicoinBalance(ctx.user.id)),
    history: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(20) }).optional()).query(({ ctx, input }) => getRewardHistory(ctx.user.id, input?.limit ?? 20)),
    issue: adminProcedure.input(z.object({ userId: z.number().int().positive(), amount: z.number().int().positive().max(10000), reason: z.enum(["approved_mapping", "corroborated_report", "completed_ride"]), referenceId: z.number().int().positive().optional() })).mutation(({ input }) => issueReward(input.userId, input.amount, input.reason, input.referenceId)),
  }),
  bookmarks: router({
    list: protectedProcedure.query(({ ctx }) => listMyBookmarks(ctx.user.id)),
    save: protectedProcedure.input(z.object({ signalId: z.number().int().positive() })).mutation(({ ctx, input }) => addBookmark(ctx.user.id, input.signalId)),
    remove: protectedProcedure.input(z.object({ signalId: z.number().int().positive() })).mutation(({ ctx, input }) => removeBookmark(ctx.user.id, input.signalId)),
  }),
  members: router({
    me: protectedProcedure.query(({ ctx }) => getMemberProfile(ctx.user.id)),
    reportDetail: protectedProcedure.input(z.object({ signalId: z.number().int().positive() })).query(({ ctx, input }) => getVerifiedReportDetail(input.signalId, ctx.user.id)),
  }),
  rides: router({
    openRequests: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(25) }).optional()).query(({ input }) => listOpenRideRequests(input?.limit ?? 25)),
    myActivity: protectedProcedure.query(({ ctx }) => listMyRideActivity(ctx.user.id)),
    request: protectedProcedure.input(z.object({ origin: z.string().min(2).max(160), destination: z.string().min(2).max(160), departureWindow: z.string().min(2).max(80), etaMinutes: z.number().int().positive().max(600).optional() })).mutation(({ ctx, input }) => createRideRequest({ ...input, passengerId: ctx.user.id })),
    offer: protectedProcedure.input(z.object({ requestId: z.number().int().positive(), seatsAvailable: z.number().int().positive().max(8).default(1) })).mutation(({ ctx, input }) => createRideOffer({ ...input, driverId: ctx.user.id })),
    acceptOffer: protectedProcedure.input(z.object({ offerId: z.number().int().positive() })).mutation(({ ctx, input }) => acceptRideOffer(input.offerId, ctx.user.id)),
    updateRequestStatus: protectedProcedure.input(z.object({ requestId: z.number().int().positive(), status: z.enum(["matched", "cancelled", "completed"]) })).mutation(({ ctx, input }) => updateRideRequestStatus(input.requestId, ctx.user.id, input.status)),
    updateOfferStatus: protectedProcedure.input(z.object({ offerId: z.number().int().positive(), status: z.enum(["accepted", "declined", "completed"]) })).mutation(({ ctx, input }) => updateRideOfferStatus(input.offerId, ctx.user.id, input.status)),
    completeOffer: protectedProcedure.input(z.object({ offerId: z.number().int().positive() })).mutation(({ ctx, input }) => completeRideAndReward(input.offerId, ctx.user.id)),
  }),
});

export type AppRouter = typeof appRouter;
