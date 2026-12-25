declare module "nodemailer" {
  export interface SmtpAuth {
    user: string;
    pass: string;
  }

  export interface SmtpTransportOptions {
    host: string;
    port: number;
    secure: boolean;
    auth: SmtpAuth;
  }

  export interface MailOptions {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }

  export interface MailTransport {
    sendMail(options: MailOptions): Promise<unknown>;
  }

  const nodemailer: {
    createTransport(options: SmtpTransportOptions): MailTransport;
  };

  export default nodemailer;
}
