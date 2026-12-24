import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import type { MailTransport } from "nodemailer";
import { getDb } from "@/server/data/db";
import { sendLoginCodeEmail } from "@/server/email/mailer";
import {
  MAX_FAILED_ATTEMPTS,
  OTP_EXPIRES_SECONDS,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_SECONDS,
} from "@/server/auth/lockout";

export interface CreateAuthOptions {
  transport?: MailTransport;
  rateLimitEnabled?: boolean;
}

export function createAuth(options: CreateAuthOptions = {}) {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  return betterAuth({
    secret,
    baseURL,
    database: prismaAdapter(getDb(), {
      provider: "postgresql",
    }),
    rateLimit: {
      enabled: options.rateLimitEnabled ?? true,
      storage: "database",
      window: RATE_LIMIT_WINDOW_SECONDS,
      max: RATE_LIMIT_MAX_REQUESTS,
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["x-vercel-forwarded-for"],
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: OTP_EXPIRES_SECONDS,
        allowedAttempts: MAX_FAILED_ATTEMPTS,
        storeOTP: "hashed",
        rateLimit: {
          window: RATE_LIMIT_WINDOW_SECONDS,
          max: RATE_LIMIT_MAX_REQUESTS,
        },
        sendVerificationOTP: async ({ email, otp }) => {
          await sendLoginCodeEmail({ to: email, code: otp }, options.transport);
        },
      }),
    ],
  });
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}
