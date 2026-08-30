import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const { acceptRideOffer, createRideOffer, listMyRideActivity } = vi.hoisted(() => ({ acceptRideOffer: vi.fn(), createRideOffer: vi.fn(), listMyRideActivity: vi.fn() }));

vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return { ...actual, acceptRideOffer, createRideOffer, listMyRideActivity };
});

function context(userId = 21): TrpcContext {
  return {
    user: { id: userId, openId: `ride-${userId}`, email: null, name: "Ride Member", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("rides router", () => {
  beforeEach(() => vi.clearAllMocks());

  it("binds offer acceptance to the passenger identity and exposes incoming offers", async () => {
    acceptRideOffer.mockResolvedValue({ offerId: 5, status: "accepted" });
    listMyRideActivity.mockResolvedValue({ requests: [], offers: [], incomingOffers: [{ id: 5, requestId: 8, seatsAvailable: 1, status: "offered" }] });
    const caller = appRouter.createCaller(context(88));
    await expect(caller.rides.acceptOffer({ offerId: 5 })).resolves.toEqual({ offerId: 5, status: "accepted" });
    await expect(caller.rides.myActivity()).resolves.toMatchObject({ incomingOffers: [{ id: 5 }] });
    expect(acceptRideOffer).toHaveBeenCalledWith(5, 88);
    expect(listMyRideActivity).toHaveBeenCalledWith(88);
  });

  it("binds a new ride offer to the authenticated driver and preserves helper rejection", async () => {
    createRideOffer.mockRejectedValue(new Error("Only verified members can offer rides"));
    await expect(appRouter.createCaller(context(34)).rides.offer({ requestId: 12, seatsAvailable: 1 })).rejects.toThrow("Only verified members can offer rides");
    expect(createRideOffer).toHaveBeenCalledWith({ requestId: 12, seatsAvailable: 1, driverId: 34 });
  });

  it("rejects malformed offer IDs at the router boundary", async () => {
    await expect(appRouter.createCaller(context()).rides.acceptOffer({ offerId: 0 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
