import { createTransport } from "nodemailer";
import { z } from "zod";

export function mailSettings(env = process.env) {
  const address = env.MAIL_FROM;
  if (!env.SMTP_URL || !address || !z.email().safeParse(address).success) return;
  let url: URL;
  try {
    url = new URL(env.SMTP_URL);
  } catch {
    return;
  }
  const secure = url.protocol === "smtps:";
  if ((!secure && url.protocol !== "smtp:") || !url.hostname || url.search || url.hash) return;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const local = ["localhost", "127.0.0.1", "::1"].includes(host) && env.NODE_ENV !== "production";
  try {
    return {
      address,
      options: {
        host, port: Number(url.port || (secure ? 465 : 587)), secure, requireTLS: !secure && !local,
        auth: url.username ? { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) } : undefined,
        connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
        disableFileAccess: true, disableUrlAccess: true,
      },
    };
  } catch {
    return;
  }
}

export function mailTransport() {
  const settings = mailSettings();
  if (!settings) return;
  const transport = createTransport(settings.options);
  return {
    async send(to: string, subject: string, text: string) {
      const result = await transport.sendMail({ from: settings.address, to, subject, text });
      if (!result.accepted.length) throw new Error("SMTP delivery was declined.");
    },
  };
}
