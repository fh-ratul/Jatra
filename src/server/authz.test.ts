import { beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();
vi.mock("@/server/db", () => ({ db: { tripMember: { findUnique } } }));

const { hasMinRole, requireTripRole } = await import("./authz");
const { HttpError } = await import("./http");

function member(role: "OWNER" | "EDITOR" | "VIEWER") {
  return { id: "m1", role, tripId: "t1", userId: "u1" };
}

async function statusOf(promise: Promise<unknown>) {
  try {
    await promise;
    return 200;
  } catch (error) {
    if (error instanceof HttpError) return error.status;
    throw error;
  }
}

describe("hasMinRole", () => {
  it("ranks VIEWER < EDITOR < OWNER", () => {
    expect(hasMinRole("OWNER", "EDITOR")).toBe(true);
    expect(hasMinRole("EDITOR", "EDITOR")).toBe(true);
    expect(hasMinRole("VIEWER", "EDITOR")).toBe(false);
    expect(hasMinRole("EDITOR", "OWNER")).toBe(false);
  });
});

describe("requireTripRole", () => {
  beforeEach(() => findUnique.mockReset());

  it("looks up the caller's membership of that trip", async () => {
    findUnique.mockResolvedValue(member("VIEWER"));
    await requireTripRole("u1", "t1", "VIEWER");
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { tripId_userId: { tripId: "t1", userId: "u1" } } }));
  });

  it("returns the membership when the role is high enough", async () => {
    findUnique.mockResolvedValue(member("OWNER"));
    await expect(requireTripRole("u1", "t1", "EDITOR")).resolves.toMatchObject({ role: "OWNER" });
  });

  it("404s for non-members and missing trips, so private trips stay hidden", async () => {
    findUnique.mockResolvedValue(null);
    expect(await statusOf(requireTripRole("u1", "t1", "VIEWER"))).toBe(404);
  });

  it.each([
    ["VIEWER", "EDITOR", 403],
    ["VIEWER", "OWNER", 403],
    ["EDITOR", "OWNER", 403],
    ["VIEWER", "VIEWER", 200],
    ["EDITOR", "EDITOR", 200],
    ["OWNER", "OWNER", 200],
  ] as const)("a %s asking for %s gets %i", async (role, min, status) => {
    findUnique.mockResolvedValue(member(role));
    expect(await statusOf(requireTripRole("u1", "t1", min))).toBe(status);
  });
});
