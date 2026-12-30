import { getCurrentUser } from "~/actions/profile";
import { getAllOrganizations, getAllUserOrganizations } from "~/server/db/calls/auth";
import ManageOrg from "~/components/organization/ManageOrg";
import type { Organization } from "~/server/db/schema";
import { Role } from "~/lib/types";

export default async function ManageOrganizationsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const userOrgs: Organization[] =
    user.currentOrgRole.roleName === Role.ADMIN
      ? await getAllOrganizations()
      : await getAllUserOrganizations(user.id);

  return <ManageOrg id={"manage-orgs"} userOrgs={userOrgs} />;
}
