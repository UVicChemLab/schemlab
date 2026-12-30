import { Resend } from "resend";
import { env } from "~/env";

/**
 * Lazily construct the Resend client so importing this module never requires
 * credentials (e.g. during `next build` page-data collection).
 */
let resendInstance: Resend | null = null;
const resend = () => {
  if (!resendInstance) resendInstance = new Resend(env.AUTH_RESEND_KEY);
  return resendInstance;
};

const domain = "https://chemistrypuzzles.ca";

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resetLink = `${domain}/auth/new-password?token=${token}`;

  await resend().emails.send({
    from: "schemlab@resend.dev",
    to: email,
    subject: "Reset your password",
    html: `<p>Click <a href="${resetLink}">here</a> to reset password.</p>`,
  });
};

export const sendVerificationEmail = async (email: string, token: string) => {
  const confirmLink = `${domain}/auth/new-verification?token=${token}`;

  await resend().emails.send({
    from: "schemlab@resend.dev",
    to: email,
    subject: "Confirm your email",
    html: `<p>Click <a href="${confirmLink}">here</a> to confirm email.</p>`,
  });
};

export const sendTwoFactorTokenEmail = async (email: string, token: string) => {
  await resend().emails.send({
    from: "schemlab@resend.dev",
    to: email,
    subject: "2FA Code",
    html: `<p>Your 2FA code: ${token}</p>`,
  });
};
