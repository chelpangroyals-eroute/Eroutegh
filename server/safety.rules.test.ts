import { describe, expect, it, vi } from "vitest";

const { addEvidence, corroborateSignal, createRouteSignal, issueReward } = vi.hoisted(() => ({ addEvidence: vi.fn(async () => ({ id: 4 })), corroborateSignal: vi.fn(async () => ({ added: true, reward: 80 })), createRouteSignal: vi.fn(async (input: unknown) => ({ id: 1, input })), issueReward: vi.fn(async (_userId: number, amount: number, reason: string) => ({ amount, reason })) }));

vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return { ...actual, addEvidence, corroborateSignal, createRouteSignal, issueReward };
});
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { canCorroborateSignal, canPublishSignal, isSupportedEvidenceMime, normalizeSignalReviewStatus, normalizeSignalVisibility, rewardForApprovedContribution } from "../shared/safety";
import { uploadEvidence } from "./db";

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

  it("blocks self-verification and restricted reports while allowing eligible verification", () => {
    expect(canCorroborateSignal(7, 7, "verified")).toBe(false);
    expect(canCorroborateSignal(7, 8, "restricted")).toBe(false);
    expect(canCorroborateSignal(7, 8, "verified")).toBe(true);
  });

  it("uses explicit contribution rewards", () => {
    expect(rewardForApprovedContribution("mapping")).toBe(120);
    expect(rewardForApprovedContribution("corroborated_report")).toBe(80);
    expect(rewardForApprovedContribution("completed_ride")).toBe(60);
  });

  it("binds corroboration to the authenticated member and keeps reward issuance admin-only", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.safety.corroborate({ signalId: 9 })).resolves.toMatchObject({ added: true, reward: 80 });
    expect(corroborateSignal).toHaveBeenCalledWith(9, 7);
    await expect(caller.rewards.issue({ userId: 8, amount: 120, reason: "approved_mapping" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(context("admin")).rewards.issue({ userId: 8, amount: 80, reason: "corroborated_report", referenceId: 9 })).resolves.toEqual({ amount: 80, reason: "corroborated_report" });
    expect(issueReward).toHaveBeenCalledWith(8, 80, "corroborated_report", 9);
  });

  it("requires explicit evidence consent at the tRPC boundary", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.safety.addEvidence({ signalId: 3, fileKey: "proof.jpg", fileUrl: "https://example.com/proof.jpg", mimeType: "image/jpeg", consentConfirmed: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.safety.addEvidence({ signalId: 3, fileKey: "proof.jpg", fileUrl: "https://example.com/proof.jpg", mimeType: "image/jpeg", consentConfirmed: true })).resolves.toEqual({ id: 4 });
    expect(addEvidence).toHaveBeenCalledWith(expect.objectContaining({ signalId: 3, uploaderId: 7, consentConfirmed: true }));
  });

  it("validates evidence MIME types and the upload size limit before storage", async () => {
    expect(isSupportedEvidenceMime("video/mp4")).toBe(true);
    expect(isSupportedEvidenceMime("video/x-msvideo")).toBe(false);
    await expect(uploadEvidence({ signalId: 3, uploaderId: 7, filename: "proof.avi", mimeType: "video/x-msvideo", base64: "AA==", visibility: "review_only" })).rejects.toThrow("Unsupported evidence type");
    await expect(uploadEvidence({ signalId: 3, uploaderId: 7, filename: "proof.mp4", mimeType: "video/mp4", base64: Buffer.alloc(8 * 1024 * 1024 + 1).toString("base64"), visibility: "review_only" })).rejects.toThrow("8 MB");
  });

  it("accepts traffic and checkpoint categories and rejects invalid router input", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.safety.submitSignal({ title: "Traffic hotspot", category: "traffic", latitude: "5.6", longitude: "-0.2", routeName: "Greater Accra", description: "Slow traffic", consentToLocation: true, visibility: "review_only" })).resolves.toMatchObject({ id: 1 });
    await expect(caller.safety.submitSignal({ title: "Police checkpoint", category: "checkpoint_concern", latitude: "5.6", longitude: "-0.2", routeName: "Greater Accra", description: "Checkpoint concern", consentToLocation: true, visibility: "community_after_review" })).resolves.toMatchObject({ id: 1 });
    await expect(caller.safety.submitSignal({ title: "Invalid", category: "not_a_category" as never, latitude: "5.6", longitude: "-0.2", routeName: "Greater Accra", description: "Invalid category", consentToLocation: true, visibility: "review_only" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects invalid ride lifecycle states before persistence", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.rides.updateRequestStatus({ requestId: 3, status: "open" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.rides.updateOfferStatus({ offerId: 3, status: "offered" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
