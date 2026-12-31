import { getCurrentUser } from "~/actions/profile";
import { getAllLevels } from "~/server/db/calls/crud";
import {
  getAllOrganizations,
  getAllUserOrganizations,
} from "~/server/db/calls/auth";
import { hasPermission } from "~/server/auth/permissions";
import ManageLevel from "~/components/level/ManageLevel";

export default async function ManageLevelsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [userOrgs, allLevels] = await Promise.all([
    hasPermission(user, "organizations", "view")
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    getAllLevels(),
  ]);
  const userLevels = allLevels.filter((level) =>
    hasPermission(user, "levels", "update", level),
  );

  return (
    <ManageLevel
      id={"manage-levels"}
      userLevels={userLevels}
      userOrgs={userOrgs}
    />
  );
}
