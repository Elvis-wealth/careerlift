import { describe, expect, it, vi } from "vitest";

const mockQueryRaw = vi.fn();

vi.mock("@/server/data/db", () => ({
  getDb: () => ({
    $queryRaw: mockQueryRaw,
  }),
}));

const { GET } = await import("@/app/api/health/route");

describe("GET /api/health", () => {
  it("returns ok with status 200 when the database answers", async () => {
    mockQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);

    const response = await GET();
    const body = (await response.json()) as { status: string };

    expect(response.status).toBe(200);
    expect(body).toEqual({ status: "ok" });
  });

  it("returns not ok with status 503 and hides error details when the database fails", async () => {
    mockQueryRaw.mockRejectedValueOnce(
      new Error("connect ECONNREFUSED db.internal:5432 for user secret-user (secret-pass)"),
    );

    const response = await GET();
    const rawText = await response.text();

    expect(response.status).toBe(503);
    expect(JSON.parse(rawText)).toEqual({ status: "not ok" });
    expect(rawText).not.toContain("secret-pass");
    expect(rawText).not.toContain("db.internal");
    expect(rawText).not.toContain("ECONNREFUSED");
  });
});
