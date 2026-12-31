import { getCurrentUser } from "~/actions/profile";
import { getAllOrganizations } from "~/server/db/calls/auth";
import { hasPermission } from "~/server/auth/permissions";
import ManageOrg from "~/components/organization/ManageOrg";
import type { Organization } from "~/server/db/schema";

export default async function ManageOrganizationsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  // Admins see every organization; every other role only sees organizations
  // they are a member of (matches the permission matrix).
  const userOrgs: Organization[] = (await getAllOrganizations()).filter((org) =>
    hasPermission(user, "organizations", "view", org),
  );

  return <ManageOrg id={"manage-orgs"} userOrgs={userOrgs} />;
}
