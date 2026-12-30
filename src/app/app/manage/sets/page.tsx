import { getCurrentUser } from "~/actions/profile";
import { getAllSets, getAllSetsForUser } from "~/server/db/calls/crud";
import { getAllOrganizations, getAllUserOrganizations } from "~/server/db/calls/auth";
import ManageSet from "~/components/set/ManageSet";
import type { Organization, Set } from "~/server/db/schema";
import { Role } from "~/lib/types";

export default async function ManageSetsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isAdmin = user.currentOrgRole.roleName === Role.ADMIN;
  const [userOrgs, userSets] = await Promise.all([
    isAdmin
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    isAdmin ? getAllSets() : getAllSetsForUser(user.id),
  ]);

  return (
    <ManageSet
      id={"manage-sets"}
      userSets={userSets}
      userOrgs={userOrgs}
    />
  );
}
