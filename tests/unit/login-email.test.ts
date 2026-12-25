import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { generateLoginCode } from "@/server/auth/otp";
import { sendLoginCodeEmail, sendWelcomeEmail } from "@/server/email/mailer";

describe("generateLoginCode", () => {
  it("always produces a 6-digit numeric code", () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateLoginCode();
      expect(code).toMatch(/^\d{6}$/);
      const num = Number(code);
      expect(num).toBeGreaterThanOrEqual(100000);
      expect(num).toBeLessThanOrEqual(999999);
    }
  });

  it("uses crypto.randomInt and never Math.random", () => {
    const source = readFileSync(path.resolve(process.cwd(), "src/server/auth/otp.ts"), "utf8");
    expect(source).toContain("randomInt(100000, 1000000)");
    expect(source).not.toContain("Math.random");
  });
});

describe("sendWelcomeEmail", () => {
  it("sends a plain-English black-and-white welcome email via the fake transport", async () => {
    const sent: Array<{ to: string; subject: string; text: string; html: string }> = [];
    const fakeTransport = {
      sendMail: vi.fn(async (mail: { to: string; subject: string; text: string; html: string }) => {
        sent.push(mail);
        return { accepted: [mail.to] };
      }),
    };

    await sendWelcomeEmail({ to: "amina@example.com" }, fakeTransport);

    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("amina@example.com");
    expect(sent[0]?.subject).toBe("Welcome to CareerLift");
    expect(sent[0]?.text).toContain("We never invent experience");
    expect(sent[0]?.html).toContain("Welcome to CareerLift");
  });
});

describe("sendLoginCodeEmail", () => {
  it("sends the 6-digit code through the injected fake transport", async () => {
    const sent: Array<{ to: string; subject: string; text: string; html: string }> = [];
    const fakeTransport = {
      sendMail: vi.fn(async (mail: { to: string; subject: string; text: string; html: string }) => {
        sent.push(mail);
        return { accepted: [mail.to] };
      }),
    };

    await sendLoginCodeEmail({ to: "amina@example.com", code: "482910" }, fakeTransport);

    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("amina@example.com");
    expect(sent[0]?.subject).toBe("Your CareerLift login code");
    expect(sent[0]?.text).toContain("482910");
    expect(sent[0]?.text).toContain("10 minutes");
    expect(sent[0]?.html).toContain("482910");
  });

  it("throws a safe error without leaking secrets when SMTP env vars are missing", async () => {
    const previousUser = process.env.SMTP_USER;
    const previousPass = process.env.SMTP_PASS;
    const previousFrom = process.env.EMAIL_FROM;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.EMAIL_FROM;

    try {
      await expect(sendLoginCodeEmail({ to: "amina@example.com", code: "123456" })).rejects.toThrow(
        "Email service is not configured.",
      );
    } finally {
      if (previousUser !== undefined) process.env.SMTP_USER = previousUser;
      if (previousPass !== undefined) process.env.SMTP_PASS = previousPass;
      if (previousFrom !== undefined) process.env.EMAIL_FROM = previousFrom;
    }
  });
});
