import { describe, expect, it } from "vitest";
import { normalizeEmail, validateEmail } from "@/lib/email-check";

describe("normalizeEmail", () => {
  it("trims surrounding spaces and lowercases email values", () => {
    expect(normalizeEmail("  AMINA@Example.COM  ")).toBe("amina@example.com");
    expect(normalizeEmail("   ")).toBe("");
  });
});

describe("validateEmail", () => {
  it("rejects empty and whitespace-only values", () => {
    expect(validateEmail("")).toBe("Enter your email address.");
    expect(validateEmail("   ")).toBe("Enter your email address.");
  });

  it("rejects malformed email addresses", () => {
    expect(validateEmail("not-an-email")).toBe("Enter a valid email address.");
    expect(validateEmail("name@")).toBe("Enter a valid email address.");
    expect(validateEmail("name@domain")).toBe("Enter a valid email address.");
  });

  it("accepts well-formed email addresses", () => {
    expect(validateEmail("amina@example.com")).toBeNull();
    expect(validateEmail("  EMEKA.NWOSU@Example.ORG  ")).toBeNull();
  });
});
