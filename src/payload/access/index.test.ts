import { describe, it, expect } from "vitest";
import { isAdmin, isAuthenticated, isAdminOrSelf } from "./index";

import type { AccessArgs } from "payload";

type MockReqUser = { id: string; role: string };

function mockArgs(user: MockReqUser | null | undefined): AccessArgs {
  return { req: { user } } as unknown as AccessArgs;
}

describe("isAdmin access control", () => {
  it("returns false when no user", () => {
    expect(isAdmin(mockArgs(null))).toBe(false);
  });

  it("returns false when user is undefined", () => {
    expect(isAdmin(mockArgs(undefined))).toBe(false);
  });

  it("returns true when user role is admin", () => {
    expect(isAdmin(mockArgs({ id: "1", role: "admin" }))).toBe(true);
  });

  it("returns false when user role is customer", () => {
    expect(isAdmin(mockArgs({ id: "1", role: "customer" }))).toBe(false);
  });
});

describe("isAuthenticated access control", () => {
  it("returns false when no user", () => {
    expect(isAuthenticated(mockArgs(null))).toBe(false);
  });

  it("returns true when user exists", () => {
    expect(
      isAuthenticated(mockArgs({ id: "1", role: "customer" })),
    ).toBe(true);
  });
});

describe("isAdminOrSelf access control", () => {
  it("returns false when no user", () => {
    expect(isAdminOrSelf(mockArgs(null))).toBe(false);
  });

  it("returns true when user is admin", () => {
    expect(
      isAdminOrSelf(mockArgs({ id: "1", role: "admin" })),
    ).toBe(true);
  });

  it("returns id filter when user is customer", () => {
    expect(
      isAdminOrSelf(mockArgs({ id: "123", role: "customer" })),
    ).toEqual({
      id: { equals: "123" },
    });
  });
});
