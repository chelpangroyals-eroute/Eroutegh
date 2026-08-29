export type SignalCategory = "traffic" | "danger_area" | "road_condition" | "checkpoint_concern" | "route_tip";
export type Visibility = "private" | "review_only" | "community_after_review";
export type ReviewStatus = "pending" | "corroborating" | "verified" | "rejected" | "restricted";

export function normalizeSignalVisibility(category: SignalCategory, requested: Visibility): Visibility {
  if (category === "checkpoint_concern") return "review_only";
  return requested;
}

export function normalizeSignalReviewStatus(category: SignalCategory): ReviewStatus {
  return category === "checkpoint_concern" ? "restricted" : "pending";
}

export function canPublishSignal(category: SignalCategory, status: ReviewStatus, visibility: Visibility) {
  return category !== "checkpoint_concern" && status === "verified" && visibility === "community_after_review";
}

export function canBookmarkSignal(category: SignalCategory, reviewStatus: ReviewStatus, visibility: Visibility) {
  return category !== "checkpoint_concern" && reviewStatus === "verified" && visibility === "community_after_review";
}

export function canCorroborateSignal(reporterId: number, viewerId: number, reviewStatus: ReviewStatus) {
  return reporterId !== viewerId && reviewStatus !== "rejected" && reviewStatus !== "restricted";
}

export const supportedEvidenceMimes = ["video/mp4", "video/webm", "video/quicktime", "image/jpeg", "image/png", "image/webp"] as const;

export function isSupportedEvidenceMime(mimeType: string) {
  return (supportedEvidenceMimes as readonly string[]).includes(mimeType);
}

export function rewardForApprovedContribution(kind: "mapping" | "corroborated_report" | "completed_ride") {
  return { mapping: 120, corroborated_report: 80, completed_ride: 60 }[kind];
}
