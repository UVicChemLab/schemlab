"use server";

import type * as z from "zod";
import type { OrganizationSchema } from "~/lib/formSchemas";
import {
  createOrganization,
  getOrgByUniqueName,
  getOrganizationRow,
  updateOrganization,
  deleteOrganization,
} from "~/server/db/calls/auth";
import { getCurrentUser } from "~/actions/profile";
import { hasPermission } from "~/server/auth/permissions";

const UNAUTHORIZED = { success: false, message: "Unauthorized" } as const;

export const createOrganizationAction = async (
  values: z.infer<typeof OrganizationSchema>,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!hasPermission(user, "organizations", "create")) {
    return { success: false, message: "You don't have permission to create organizations" };
  }

  return createOrganization(
    user.id,
    values.uniqueName,
    values.name,
    values.description,
    values.image,
    values.link,
  );
};

export const updateOrganizationAction = async (
  values: z.infer<typeof OrganizationSchema>,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const organization = await getOrgByUniqueName(values.uniqueName);
  if (!organization) {
    return { success: false, message: "Organization not found" };
  }

  const orgRow = await getOrganizationRow(organization.id);
  if (!orgRow) return { success: false, message: "Organization not found" };
  if (!hasPermission(user, "organizations", "update", orgRow)) {
    return {
      success: false,
      message: "You don't have permission to update this organization",
    };
  }

  return updateOrganization(
    organization.id,
    values.uniqueName,
    values.name,
    values.description,
    values.image,
    values.link,
  );
};

export const deleteOrganizationAction = async (orgId: number) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const orgRow = await getOrganizationRow(orgId);
  if (!orgRow) return { success: false, message: "Organization not found" };
  if (!hasPermission(user, "organizations", "delete", orgRow)) {
    return {
      success: false,
      message: "You don't have permission to delete this organization",
    };
  }

  return deleteOrganization(orgId);
};

/**
 * Listing for the profile "join organization" flow. Deliberately returns all
 * organizations so users can find and request to join them (join permission is
 * universal in the permission matrix).
 */
export const getJoinableOrganizationsAction = async () => {
  const { getAllOrganizations } = await import("~/server/db/calls/auth");
  return await getAllOrganizations();
};

/** Public sign-up form data: organizations to join + available roles. */
export const getRegistrationOptionsAction = async () => {
  const { getAllOrganizations, getAllRoles } = await import(
    "~/server/db/calls/auth"
  );
  const [organizations, roles] = await Promise.all([
    getAllOrganizations(),
    getAllRoles(),
  ]);
  return { organizations, roles };
};
