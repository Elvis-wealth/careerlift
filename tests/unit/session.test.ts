import { describe, expect, it, vi } from "vitest";
import { hashSessionToken, SESSION_COOKIE_NAME } from "@/server/auth/auth";

const mockCookieGet = vi.fn();
const mockFindUnique = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: mockCookieGet,
  }),
}));

vi.mock("@/server/data/db", () => ({
  getDb: () => ({
    session: {
      findUnique: mockFindUnique,
    },
  }),
}));

const { getServerSession } = await import("@/server/auth/session");

describe("getServerSession", () => {
  it("returns null when no session cookie is present", async () => {
    mockCookieGet.mockReturnValueOnce(undefined);
    const session = await getServerSession();
    expect(session).toBeNull();
  });

  it("returns null when session is expired", async () => {
    mockCookieGet.mockReturnValueOnce({ name: SESSION_COOKIE_NAME, value: "raw-token" });
    mockFindUnique.mockResolvedValueOnce({
      id: "s1",
      userId: "u1",
      expiresAt: new Date(Date.now() - 1000),
    });

    const session = await getServerSession();
    expect(session).toBeNull();
  });

  it("looks up the hashed token and returns active session", async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    mockCookieGet.mockReturnValueOnce({ name: SESSION_COOKIE_NAME, value: "raw-token" });
    mockFindUnique.mockResolvedValueOnce({
      id: "s1",
      userId: "u1",
      expiresAt,
    });

    const session = await getServerSession();
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { token: hashSessionToken("raw-token") },
    });
    expect(session).toEqual({ id: "s1", userId: "u1", expiresAt });
  });
});
