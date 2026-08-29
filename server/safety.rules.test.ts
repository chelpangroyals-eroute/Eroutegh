import { describe, expect, it } from "vitest";
import { canPublishSignal, normalizeSignalReviewStatus, normalizeSignalVisibility, rewardForApprovedContribution } from "../shared/safety";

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
});
