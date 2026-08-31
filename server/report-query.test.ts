import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const { listVisibleSignals, getMemberProfile } = vi.hoisted(() => ({ listVisibleSignals: vi.fn(), getMemberProfile: vi.fn() }));
vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return { ...actual, listVisibleSignals, getMemberProfile };
});

function context(userId = 12): TrpcContext {
  return { user: { id: userId, openId: `query-${userId}`, email: null, name: "Member", loginMethod: "test", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("report and profile query contracts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes combined category, trusted sort, and search inputs to the visible-signal helper", async () => {
    listVisibleSignals.mockResolvedValue([]);
    await expect(appRouter.createCaller(context()).safety.visibleSignals({ category: "traffic", sort: "trusted", search: "Mallam" })).resolves.toEqual([]);
    expect(listVisibleSignals).toHaveBeenCalledWith(20, "traffic", "trusted", "Mallam");
  });

  it("keeps profile reads bound to the authenticated member", async () => {
    getMemberProfile.mockResolvedValue({ id: 12, name: "Member", verificationStatus: "verified", contributionLevel: 1, routeHistoryCount: 0, verifiedReports: [] });
    await expect(appRouter.createCaller(context(12)).members.me()).resolves.toMatchObject({ id: 12, verificationStatus: "verified" });
    expect(getMemberProfile).toHaveBeenCalledWith(12);
  });

  it("rejects invalid report filter values before persistence", async () => {
    await expect(appRouter.createCaller(context()).safety.visibleSignals({ category: "checkpoint" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
