import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { canBookmarkSignal } from "../shared/safety";
import { reportBookmarks } from "../drizzle/schema";
import { getTableConfig } from "drizzle-orm/mysql-core";

const { listMyBookmarks, addBookmark, removeBookmark } = vi.hoisted(() => ({ listMyBookmarks: vi.fn(), addBookmark: vi.fn(), removeBookmark: vi.fn() }));

vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return { ...actual, listMyBookmarks, addBookmark, removeBookmark };
});

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createContext(userId = 42): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `member-${userId}`,
    email: `member-${userId}@example.com`,
    name: "Eroute Member",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("bookmark eligibility policy", () => {
  it("declares one database row per member/report pair", () => {
    const uniqueColumns = getTableConfig(reportBookmarks).uniqueConstraints.map((constraint) => constraint.columns.map((column) => column.name));
    expect(uniqueColumns).toContainEqual(["userId", "signalId"]);
  });
  it("allows only verified community-visible non-checkpoint reports", () => {
    expect(canBookmarkSignal("traffic", "verified", "community_after_review")).toBe(true);
    expect(canBookmarkSignal("checkpoint_concern", "verified", "community_after_review")).toBe(false);
    expect(canBookmarkSignal("traffic", "restricted", "community_after_review")).toBe(false);
    expect(canBookmarkSignal("traffic", "verified", "review_only")).toBe(false);
  });
});

describe("bookmarks router", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists bookmarks for the authenticated member only", async () => {
    listMyBookmarks.mockResolvedValue([{ id: 1, signalId: 9, title: "Verified report" }]);
    const result = await appRouter.createCaller(createContext(77)).bookmarks.list();
    expect(result).toEqual([{ id: 1, signalId: 9, title: "Verified report" }]);
    expect(listMyBookmarks).toHaveBeenCalledWith(77);
  });

  it("passes the authenticated owner to repeated saves without creating a second client-side action contract", async () => {
    addBookmark.mockResolvedValue({ signalId: 9, saved: true });
    const caller = appRouter.createCaller(createContext(77));
    await caller.bookmarks.save({ signalId: 9 });
    await caller.bookmarks.save({ signalId: 9 });
    expect(addBookmark).toHaveBeenNthCalledWith(1, 77, 9);
    expect(addBookmark).toHaveBeenNthCalledWith(2, 77, 9);
    expect(addBookmark).toHaveBeenCalledTimes(2);
  });

  it("passes ownership to removal and rejects invalid signal IDs", async () => {
    removeBookmark.mockResolvedValue({ signalId: 9, saved: false });
    const result = await appRouter.createCaller(createContext(12)).bookmarks.remove({ signalId: 9 });
    expect(result).toEqual({ signalId: 9, saved: false });
    expect(removeBookmark).toHaveBeenCalledWith(12, 9);
    await expect(appRouter.createCaller(createContext()).bookmarks.save({ signalId: 0 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
