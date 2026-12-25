import nodemailer, { type MailTransport } from "nodemailer";

export interface LoginCodeEmail {
  to: string;
  code: string;
}

export interface WelcomeEmail {
  to: string;
}

interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

function readSmtpSettings(): SmtpSettings {
  const host = process.env.BREVO_SMTP_HOST ?? "smtp-relay.brevo.com";
  const port = Number(process.env.BREVO_SMTP_PORT ?? "465");
  const user = process.env.BREVO_SMTP_USER ?? "";
  const pass = process.env.BREVO_SMTP_PASS ?? "";
  const from = process.env.EMAIL_FROM ?? "";

  if (!user || !pass || !from) {
    throw new Error("Email service is not configured.");
  }

  return { host, port, user, pass, from };
}

export function createBrevoTransport(settings = readSmtpSettings()): MailTransport {
  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
  });
}

function resolveTransportAndFrom(transport?: MailTransport): {
  activeTransport: MailTransport;
  from: string;
} {
  const from = process.env.EMAIL_FROM ?? "";
  if (!transport && !from) {
    throw new Error("Email service is not configured.");
  }
  return {
    activeTransport: transport ?? createBrevoTransport(),
    from: from || "no-reply@example.com",
  };
}

/**
 * Sends a 6-digit login code and waits for the SMTP server to accept it.
 * Pass a fake transport in tests so no real email is ever sent.
 */
export async function sendLoginCodeEmail(
  message: LoginCodeEmail,
  transport?: MailTransport,
): Promise<void> {
  const { activeTransport, from } = resolveTransportAndFrom(transport);
  await activeTransport.sendMail({
    from,
    to: message.to,
    subject: "Your CareerLift login code",
    text: `Your CareerLift login code is ${message.code}. It expires in 10 minutes.`,
    html: `<p>Your CareerLift login code is <strong>${message.code}</strong>.</p><p>It expires in 10 minutes.</p>`,
  });
}

function buildWelcomeHtml(): string {
  return [
    '<div style="font-family:system-ui,-apple-system,sans-serif;color:black;background:white;max-width:520px;margin:0 auto;padding:32px 24px;border:1px solid black;">',
    '<p style="font-size:18px;font-weight:700;margin:0 0 24px;">CareerLift</p>',
    '<h1 style="font-size:24px;font-weight:700;margin:0 0 12px;">Welcome to CareerLift</h1>',
    '<p style="font-size:15px;line-height:1.5;margin:0 0 16px;">Your account is ready. CareerLift helps Nigerian graduates turn real experience into clear CVs and cover letters matched to specific job adverts.</p>',
    '<p style="font-size:15px;font-weight:600;margin:0 0 8px;">What you stay in control of:</p>',
    '<ul style="font-size:15px;line-height:1.6;margin:0 0 20px;padding-left:20px;">',
    "<li>We never invent experience, grades, dates, or numbers.</li>",
    "<li>Every suggestion explains why, and nothing changes until you accept it.</li>",
    "<li>You sign in with a 6-digit emailed code — no password to remember.</li>",
    "</ul>",
    '<p style="font-size:13px;line-height:1.5;margin:0;border-top:1px solid black;padding-top:16px;">If you did not create this account, you can safely ignore this email.</p>',
    "</div>",
  ].join("");
}

function buildWelcomeText(): string {
  return [
    "Welcome to CareerLift",
    "",
    "Your account is ready. CareerLift helps Nigerian graduates turn real experience into clear CVs and cover letters matched to specific job adverts.",
    "",
    "What you stay in control of:",
    "- We never invent experience, grades, dates, or numbers.",
    "- Every suggestion explains why, and nothing changes until you accept it.",
    "- You sign in with a 6-digit emailed code — no password to remember.",
    "",
    "If you did not create this account, you can safely ignore this email.",
  ].join("\n");
}

/**
 * Sends the welcome email for newly created accounts.
 * Callers fire-and-forget this so it never blocks OTP delivery or sign-in.
 */
export async function sendWelcomeEmail(
  message: WelcomeEmail,
  transport?: MailTransport,
): Promise<void> {
  const { activeTransport, from } = resolveTransportAndFrom(transport);
  await activeTransport.sendMail({
    from,
    to: message.to,
    subject: "Welcome to CareerLift",
    text: buildWelcomeText(),
    html: buildWelcomeHtml(),
  });
}
