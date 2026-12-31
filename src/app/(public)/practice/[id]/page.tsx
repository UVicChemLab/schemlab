import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PracticeCard from "~/components/question/PracticeCard";
import { getQuestionById } from "~/server/db/calls/crud";

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const question = await getQuestionById(parseInt(id));
  return {
    title: `Question ${question?.number ?? id} - Practice`,
  };
}

const PracticeQuestionPage = async ({ params }: { params: Params }) => {
  const { id } = await params;
  const question = await getQuestionById(parseInt(id));
  if (!question) notFound();

  // Never serialize the answer to the client - checking happens in a server
  // action and the solution is only fetched via the reveal action.
  const { answer: _answer, ...safeQuestion } = question;
  return (
    <div>
      <PracticeCard question={safeQuestion} />
    </div>
  );
};

export default PracticeQuestionPage;
