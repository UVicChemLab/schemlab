import { getCurrentUser } from "~/actions/profile";
import { getAllLevels, getAllLevelsForUser } from "~/server/db/calls/crud";
import { getAllOrganizations, getAllUserOrganizations } from "~/server/db/calls/auth";
import ManageLevel from "~/components/level/ManageLevel";
import type { Organization, Level } from "~/server/db/schema";
import { Role } from "~/lib/types";

export default async function ManageLevelsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isAdmin = user.currentOrgRole.roleName === Role.ADMIN;
  const [userOrgs, userLevels] = await Promise.all([
    isAdmin
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    isAdmin ? getAllLevels() : getAllLevelsForUser(user.id),
  ]);

  return (
    <ManageLevel
      id={"manage-levels"}
      userLevels={userLevels}
      userOrgs={userOrgs}
    />
  );
}
