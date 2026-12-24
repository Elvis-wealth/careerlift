import nodemailer, { type MailTransport } from "nodemailer";

export interface LoginCodeEmail {
  to: string;
  code: string;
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

/**
 * Sends a 6-digit login code and waits for the SMTP server to accept it.
 * Pass a fake transport in tests so no real email is ever sent.
 */
export async function sendLoginCodeEmail(
  message: LoginCodeEmail,
  transport?: MailTransport,
): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "";
  if (!transport && !from) {
    throw new Error("Email service is not configured.");
  }

  const activeTransport = transport ?? createBrevoTransport();
  await activeTransport.sendMail({
    from: from || "no-reply@example.com",
    to: message.to,
    subject: "Your CareerLift login code",
    text: `Your CareerLift login code is ${message.code}. It expires in 10 minutes.`,
    html: `<p>Your CareerLift login code is <strong>${message.code}</strong>.</p><p>It expires in 10 minutes.</p>`,
  });
}
