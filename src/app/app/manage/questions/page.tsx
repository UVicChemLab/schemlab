import { getCurrentUser } from "~/actions/profile";
import { getAllQuestions } from "~/server/db/calls/crud";
import { hasPermission } from "~/server/auth/permissions";
import ManageQuestion from "~/components/question/ManageQuestion";

export default async function ManageQuestionsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const allQuestions = await getAllQuestions();
  const userQuestions = allQuestions.filter((question) =>
    hasPermission(user, "questions", "update", question),
  );

  return (
    <ManageQuestion id={"manage-questions"} userQuestions={userQuestions} />
  );
}
