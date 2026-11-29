import { createTransport } from "nodemailer";
import { smtpConfiguration } from "@/src/config/runtime";

export const mailSettings = smtpConfiguration;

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
