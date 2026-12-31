import { getCurrentUser } from "~/actions/profile";
import { getAllSets } from "~/server/db/calls/crud";
import {
  getAllOrganizations,
  getAllUserOrganizations,
} from "~/server/db/calls/auth";
import { hasPermission } from "~/server/auth/permissions";
import ManageSet from "~/components/set/ManageSet";

export default async function ManageSetsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  // Show everything the user can manage: all sets for admins, their
  // organization's sets for org admins, and their own sets otherwise.
  const [userOrgs, allSets] = await Promise.all([
    // Admins can manage rows from any organization, so they need every
    // organization available when editing; other roles only use their own.
    hasPermission(user, "organizations", "view")
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    getAllSets(),
  ]);
  const userSets = allSets.filter((set) =>
    hasPermission(user, "sets", "update", set),
  );

  return (
    <ManageSet
      id={"manage-sets"}
      userSets={userSets}
      userOrgs={userOrgs}
    />
  );
}
