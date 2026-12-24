import { describe, expect, it } from "vitest";
import { validateEmail } from "@/lib/email-check";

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
    expect(validateEmail("  emeka.nwosu@example.org  ")).toBeNull();
  });
});
