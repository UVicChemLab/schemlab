"use server";

import type * as z from "zod";
import bcrypt from "bcryptjs";
import { RegisterSchema } from "~/lib/formSchemas";
import { getUserByEmail } from "~/server/db/calls/auth";
import { createUser } from "~/server/db/calls/auth";
import { generateVerificationToken } from "~/lib/tokens";
import { sendVerificationEmail } from "~/lib/mail";
import { Role } from "~/lib/types";

export const register = async (values: z.infer<typeof RegisterSchema>) => {
  const validatedFields = RegisterSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: "Invalid fields!" };
  }

  const { email, name, password, organization } = validatedFields.data;
  const hashedPassword = await bcrypt.hash(password, 10);

  const existingUser = await getUserByEmail(email);

  if (existingUser) {
    return { error: "Email already in use!" };
  }

  // Self-registration always creates a student. Elevated roles are granted
  // out-of-band (database/admin provisioning), never by trusting the submitter.
  await createUser(name, email, hashedPassword, organization, Role.STUDENT);
  const verificationToken = await generateVerificationToken(email);
  if (!verificationToken) {
    return { error: "Error creating verification token!" };
  }

  try {
    await sendVerificationEmail(
      verificationToken.identifier,
      verificationToken.token,
    );
  } catch (error) {
    // The account and token exist; an email-delivery failure should not make
    // the sign-up look like it failed (the address would then be "in use").
    console.error("Failed to send verification email:", error);
  }

  return { success: "Confirmation email sent!" };
};
