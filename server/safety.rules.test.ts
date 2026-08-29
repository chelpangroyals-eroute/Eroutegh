import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { canPublishSignal, normalizeSignalReviewStatus, normalizeSignalVisibility, rewardForApprovedContribution } from "../shared/safety";

function context(role: "user" | "admin" = "user", user: TrpcContext["user"] = undefined): TrpcContext {
  return {
    user: user ?? { id: 7, openId: "test-user", name: "Test User", email: "test@example.com", loginMethod: "test", role, verificationStatus: "verified", contributionLevel: 2, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("safety rules", () => {
  it("keeps checkpoint concerns in review-only visibility", () => {
    expect(normalizeSignalVisibility("checkpoint_concern", "community_after_review")).toBe("review_only");
    expect(normalizeSignalReviewStatus("checkpoint_concern")).toBe("restricted");
  });

  it("publishes only verified non-checkpoint signals", () => {
    expect(canPublishSignal("traffic", "verified", "community_after_review")).toBe(true);
    expect(canPublishSignal("checkpoint_concern", "verified", "community_after_review")).toBe(false);
    expect(canPublishSignal("traffic", "pending", "community_after_review")).toBe(false);
  });

  it("uses explicit contribution rewards", () => {
    expect(rewardForApprovedContribution("mapping")).toBe(120);
    expect(rewardForApprovedContribution("corroborated_report")).toBe(80);
    expect(rewardForApprovedContribution("completed_ride")).toBe(60);
  });

  it("does not allow a regular member to issue rewards", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.rewards.issue({ userId: 8, amount: 120, reason: "approved_mapping" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("requires explicit evidence consent at the tRPC boundary", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.safety.addEvidence({ signalId: 3, fileKey: "proof.jpg", fileUrl: "https://example.com/proof.jpg", mimeType: "image/jpeg", consentConfirmed: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects invalid ride lifecycle states before persistence", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.rides.updateRequestStatus({ requestId: 3, status: "open" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.rides.updateOfferStatus({ offerId: 3, status: "offered" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
