import { describe, expect, it } from "vitest";
import { sendOtpSchema, verifyOtpSchema } from "@/server/auth/schemas";

describe("auth Zod schemas", () => {
  it("trims and lowercases valid emails in sendOtpSchema", () => {
    const parsed = sendOtpSchema.safeParse({ email: "  AMINA@Example.COM  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("amina@example.com");
    }
  });

  it("rejects empty and malformed emails", () => {
    expect(sendOtpSchema.safeParse({ email: "   " }).success).toBe(false);
    expect(sendOtpSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });

  it("validates 6-digit numeric OTP codes", () => {
    expect(verifyOtpSchema.safeParse({ email: "amina@example.com", otp: " 482910 " }).success).toBe(
      true,
    );
    expect(verifyOtpSchema.safeParse({ email: "amina@example.com", otp: "12345" }).success).toBe(
      false,
    );
    expect(verifyOtpSchema.safeParse({ email: "amina@example.com", otp: "12ab56" }).success).toBe(
      false,
    );
  });
});
