import { getCurrentUser } from "~/actions/profile";
import { getAllQuestions, getAllQuestionsForUser } from "~/server/db/calls/crud";
import ManageQuestion from "~/components/question/ManageQuestion";
import { Role } from "~/lib/types";

export default async function ManageQuestionsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const userQuestions =
    user.currentOrgRole.roleName === Role.ADMIN
      ? await getAllQuestions()
      : await getAllQuestionsForUser(user.id);

  return <ManageQuestion id={"manage-questions"} userQuestions={userQuestions} />;
}
