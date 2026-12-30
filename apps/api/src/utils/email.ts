import { Resend } from "resend";
import { env } from "@/env";

export type PasswordLink = { email: string; url: string };
export type SendPasswordLink = (link: PasswordLink) => Promise<void>;

const message = (url: string) => ({
  subject: "ตั้งรหัสผ่าน Slip Tracker",
  text: `เปิดลิงก์นี้เพื่อตั้งรหัสผ่านของคุณ ลิงก์ใช้ได้ 1 ชั่วโมงและใช้ได้ครั้งเดียว\n\n${url}\n\nถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้`,
  html: `<p>กดลิงก์นี้เพื่อตั้งรหัสผ่านของคุณ ลิงก์ใช้ได้ 1 ชั่วโมงและใช้ได้ครั้งเดียว</p>
<p><a href="${url}">ตั้งรหัสผ่าน</a></p>
<p>ถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้</p>`,
});

/** Prints the link in the terminal. For `bun run auth:link`, and for development without Resend. */
export const printPasswordLink: SendPasswordLink = async ({ email, url }) =>
  console.log(`\nSet the password of ${email} here (works once, for 1 hour):\n${url}\n`);

/** Sends with Resend when there is a key. A problem is only logged, so nobody learns which emails exist. */
export const createPasswordLinkSender = (): SendPasswordLink => {
  if (!env.resendApiKey) {
    if (env.isDevelopment) return printPasswordLink;
    return async () => console.error("No email was sent: set RESEND_API_KEY, or run `bun run auth:link <email>`");
  }
  const resend = new Resend(env.resendApiKey);
  return async ({ email, url }) => {
    const { error } = await resend.emails.send({ from: env.emailFrom, to: email, ...message(url) });
    if (error) console.error(`Resend did not send the email: ${error.name}: ${error.message}`);
  };
};
