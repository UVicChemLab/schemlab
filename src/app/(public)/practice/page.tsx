import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { getQuestionSummaries } from "~/server/db/calls/crud";
import QuestionGrid from "~/components/question/QuestionGrid";

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/app/home");
  const userQuestions = await getQuestionSummaries();
  return (
    <main className="p-[2rem]">
      <QuestionGrid questions={userQuestions} />
    </main>
  );
}
