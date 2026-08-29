import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createRouteSignal, getCedicoinBalance, listVisibleSignals } from "./db";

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
    visibleSignals: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(20) }).optional()).query(({ input }) => listVisibleSignals(input?.limit ?? 20)),
    submitSignal: protectedProcedure.input(z.object({
      title: z.string().min(4).max(180),
      category: signalCategory,
      latitude: z.string().min(1).max(32),
      longitude: z.string().min(1).max(32),
      routeName: z.string().max(160).optional(),
      description: z.string().max(2000).optional(),
      consentToLocation: z.boolean(),
      visibility: z.enum(["private", "review_only", "community_after_review"]).default("review_only"),
    })).mutation(({ ctx, input }) => createRouteSignal({ ...input, reporterId: ctx.user.id })),
  }),
  rewards: router({
    balance: protectedProcedure.query(({ ctx }) => getCedicoinBalance(ctx.user.id)),
  }),
});

export type AppRouter = typeof appRouter;
