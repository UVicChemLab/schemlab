import { getCurrentUser } from "~/actions/profile";
import { getAllTypes } from "~/server/db/calls/crud";
import {
  getAllOrganizations,
  getAllUserOrganizations,
} from "~/server/db/calls/auth";
import { hasPermission } from "~/server/auth/permissions";
import ManageType from "~/components/type/ManageType";

export default async function ManageTypesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [userOrgs, allTypes] = await Promise.all([
    hasPermission(user, "organizations", "view")
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    getAllTypes(),
  ]);
  const userQuestionTypes = allTypes.filter((qType) =>
    hasPermission(user, "types", "update", qType),
  );

  return (
    <ManageType
      id={"manage-qtypes"}
      userQuestionTypes={userQuestionTypes}
      userOrgs={userOrgs}
    />
  );
}
