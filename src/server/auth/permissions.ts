import {
  type RolesWithPermissions,
  type ExtendedUser,
  type Permissions,
  Role,
} from "~/lib/types";

/**
 * True when the user holds the orgAdmin role in the organization that owns a
 * row. `organizationId` may be null (legacy rows / sign-up placeholder) -
 * org-scoped management never applies to those.
 */
export function isOrgAdminOf(
  user: ExtendedUser,
  organizationId: number | null | undefined,
): boolean {
  if (organizationId == null) return false;
  return user.orgRoles.some(
    (orgRole) =>
      orgRole.roleName === Role.ORGADMIN &&
      orgRole.organizationId === organizationId,
  );
}

const ROLES = {
  admin: {
    organizations: {
      view: true,
      create: true,
      update: true,
      delete: true,
      join: true,
    },
    sets: {
      view: true,
      create: true,
      update: true,
      delete: true,
    },
    types: {
      view: true,
      create: true,
      update: true,
      delete: true,
    },
    levels: {
      view: true,
      create: true,
      update: true,
      delete: true,
    },
    questions: {
      view: true,
      create: true,
      update: true,
      delete: true,
    },
  },
  orgAdmin: {
    organizations: {
      view: (user, org) =>
        user.orgRoles.some(
          (orgRole) => orgRole.organizationUniqueName === org.uniqueName,
        ),
      create: true,
      // orgAdmins manage the profile of any organization they administer
      update: (user, org) =>
        user.id === org.createdBy || isOrgAdminOf(user, org.id),
      // deleting an entire organization stays creator-only (cascades everything)
      delete: (user, org) => user.id === org.createdBy,
      join: true,
    },
    sets: {
      view: true,
      create: true,
      update: (user, set) =>
        user.id === set.createdBy || isOrgAdminOf(user, set.organizationId),
      delete: (user, set) =>
        user.id === set.createdBy || isOrgAdminOf(user, set.organizationId),
    },
    types: {
      view: true,
      create: true,
      update: (user, type) =>
        user.id === type.createdBy || isOrgAdminOf(user, type.organizationId),
      delete: (user, type) =>
        user.id === type.createdBy || isOrgAdminOf(user, type.organizationId),
    },
    levels: {
      view: true,
      create: true,
      update: (user, level) =>
        user.id === level.createdBy || isOrgAdminOf(user, level.organizationId),
      delete: (user, level) =>
        user.id === level.createdBy || isOrgAdminOf(user, level.organizationId),
    },
    questions: {
      view: true,
      create: true,
      update: (user, question) =>
        user.id === question.createdBy ||
        isOrgAdminOf(user, question.organizationId),
      delete: (user, question) =>
        user.id === question.createdBy ||
        isOrgAdminOf(user, question.organizationId),
    },
  },
  instructor: {
    organizations: {
      view: (user, org) =>
        user.orgRoles.some(
          (orgRole) => orgRole.organizationUniqueName === org.uniqueName,
        ),
      create: true,
      join: true,
    },
    sets: {
      view: true,
      create: true,
      update: (user, set) => user.id === set.createdBy,
      delete: (user, set) => user.id === set.createdBy,
    },
    types: {
      view: true,
      create: true,
      update: (user, type) => user.id === type.createdBy,
      delete: (user, type) => user.id === type.createdBy,
    },
    levels: {
      view: true,
      create: true,
      update: (user, level) => user.id === level.createdBy,
      delete: (user, level) => user.id === level.createdBy,
    },
    questions: {
      view: true,
      create: true,
      update: (user, question) => user.id === question.createdBy,
      delete: (user, question) => user.id === question.createdBy,
    },
  },
  student: {
    organizations: {
      view: (user, org) =>
        user.orgRoles.some(
          (orgRole) => orgRole.organizationUniqueName === org.uniqueName,
        ),
      create: true,
      join: true,
    },
    sets: {
      view: true,
      create: true,
      update: (user, set) => user.id === set.createdBy,
      delete: (user, set) => user.id === set.createdBy,
    },
    types: {
      view: true,
      create: true,
      update: (user, type) => user.id === type.createdBy,
      delete: (user, type) => user.id === type.createdBy,
    },
    levels: {
      view: true,
      create: true,
      update: (user, level) => user.id === level.createdBy,
      delete: (user, level) => user.id === level.createdBy,
    },
    questions: {
      view: true,
      create: true,
      update: (user, question) => user.id === question.createdBy,
      delete: (user, question) => user.id === question.createdBy,
    },
  },
} as const satisfies RolesWithPermissions;

export function hasPermission<Resource extends keyof Permissions>(
  user: ExtendedUser,
  resource: Resource,
  action: Permissions[Resource]["action"],
  data?: Permissions[Resource]["dataType"],
) {
  return user.orgRoles.some((orgRole) => {
    const permission = (ROLES as RolesWithPermissions)[orgRole.roleName][
      resource
    ]?.[action];
    if (permission == null) return false;

    if (typeof permission === "boolean") return permission;
    return data != null && permission(user, data);
  });
}
