"use server";

import type * as z from "zod";
import bcrypt from "bcryptjs";
import type { ProfileSchema } from "~/lib/formSchemas";
import {
  getUserByEmail,
  getUserById,
  getUserOrganizationRoles,
  updateUser,
  createUserOrganizationRole,
  getOrgByUniqueName,
  setPendingUserEmail,
} from "~/server/db/calls/auth";
import { generateVerificationToken } from "~/lib/tokens";
import { sendVerificationEmail } from "~/lib/mail";
import { auth } from "~/server/auth";

export const getCurrentUser = async () => {
  const session = await auth();
  if (!session?.user) return null;

  // Org roles can change during a session (creating/joining an organization).
  // Read them fresh from the database so server-side permission checks are
  // never rejected because the JWT has not been refreshed yet.
  const orgRoles = await getUserOrganizationRoles(session.user.id);
  if (orgRoles.length > 0) {
    return { ...session.user, orgRoles };
  }
  return session.user;
};

export const profile = async (values: z.infer<typeof ProfileSchema>) => {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Unauthorized!" };
  }

  if (user.id) {
    const dbUser = await getUserById(user.id);
    if (!dbUser) {
      return { error: "Unauthorized!" };
    }

    if (user.isOAuth) {
      values.email = undefined;
      values.password = undefined;
      values.newPassword = undefined;
      values.isTwoFactorEnabled = undefined;
    }

    // Validate the password change before any other mutation side effects.
    if (values.password && values.newPassword && dbUser.password) {
      const passwordsMatch = await bcrypt.compare(
        values.password,
        dbUser.password,
      );

      if (!passwordsMatch) {
        return { error: "Incorrect password!" };
      }

      const hashedPassword = await bcrypt.hash(values.newPassword, 10);

      values.password = hashedPassword;
      values.newPassword = undefined;
    }

    const emailChanged = !!values.email && values.email !== user.email;
    if (emailChanged) {
      const existingUser = await getUserByEmail(values.email!);

      if (existingUser && existingUser.id !== user.id) {
        return { error: "Email already in use!" };
      }
    }

    if (values.organization) {
      const currentOrgRoles = await getUserOrganizationRoles(user.id);
      if (
        currentOrgRoles.some(
          (orgRole) => orgRole.organizationUniqueName === values.organization,
        )
      ) {
        return { error: "You are already a member of this organization!" };
      }

      const targetOrg = await getOrgByUniqueName(values.organization);
      if (!targetOrg) {
        return { error: "Organization not found!" };
      }

      await createUserOrganizationRole(user.id, values.organization);
    }

    if (emailChanged) {
      const verificationToken = await generateVerificationToken(values.email!);

      if (!verificationToken) {
        return { error: "Failed to generate verification token!" };
      }

      await sendVerificationEmail(
        verificationToken.identifier,
        verificationToken.token,
      );

      // Store the new address immediately (unverified) so the verification
      // link - whose identifier is the new email - resolves to this user.
      await setPendingUserEmail(user.id, values.email!);
    }

    await updateUser(
      user.id,
      values.name,
      values.email,
      values.password,
      values.isTwoFactorEnabled,
    );

    return {
      success: emailChanged
        ? "Verification email sent!"
        : "Profile Updated!",
    };
  }
};
