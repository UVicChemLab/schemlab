import { getCurrentUser } from "~/actions/profile";
import { getAllTypes, getAllTypesForUser } from "~/server/db/calls/crud";
import { getAllOrganizations, getAllUserOrganizations } from "~/server/db/calls/auth";
import ManageType from "~/components/type/ManageType";
import type { Organization, QuestionType } from "~/server/db/schema";
import { Role } from "~/lib/types";

export default async function ManageTypesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isAdmin = user.currentOrgRole.roleName === Role.ADMIN;
  const [userOrgs, userQuestionTypes] = await Promise.all([
    isAdmin
      ? getAllOrganizations()
      : getAllUserOrganizations(user.id),
    isAdmin ? getAllTypes() : getAllTypesForUser(user.id),
  ]);

  return (
    <ManageType
      id={"manage-qtypes"}
      userQuestionTypes={userQuestionTypes}
      userOrgs={userOrgs}
    />
  );
}
