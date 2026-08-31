import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const { listNotifications, markNotificationRead } = vi.hoisted(() => ({ listNotifications: vi.fn(), markNotificationRead: vi.fn() }));
vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return { ...actual, listNotifications, markNotificationRead };
});

function context(userId = 42): TrpcContext {
  return { user: { id: userId, openId: `notification-${userId}`, email: null, name: "Member", loginMethod: "test", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("notifications router", () => {
  beforeEach(() => vi.clearAllMocks());
  it("binds notification listing and mark-read to the current member", async () => {
    listNotifications.mockResolvedValue([{ id: 1, userId: 42, type: "ride_accepted", title: "Ride accepted", body: "A verified motorist accepted your route.", readAt: null }]);
    markNotificationRead.mockResolvedValue({ notificationId: 1, read: true });
    const caller = appRouter.createCaller(context(42));
    await expect(caller.notifications.list({ limit: 10 })).resolves.toMatchObject([{ userId: 42, readAt: null }]);
    await expect(caller.notifications.markRead({ notificationId: 1 })).resolves.toEqual({ notificationId: 1, read: true });
    expect(listNotifications).toHaveBeenCalledWith(42, 10);
    expect(markNotificationRead).toHaveBeenCalledWith(1, 42);
  });

  it("rejects invalid notification limits at the router boundary", async () => {
    await expect(appRouter.createCaller(context()).notifications.list({ limit: 0 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
