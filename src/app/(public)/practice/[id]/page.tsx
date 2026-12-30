import type { Metadata } from "next";
import PracticeCard from "~/components/question/PracticeCard";
import { type Question } from "~/server/db/schema";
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
    title: `Question ${question?.number ?? id} — Practice`,
  };
}

const PracticeQuestionPage = async ({ params }: { params: Params }) => {
  const { id } = await params;
  const questionDets: Question = await getQuestionById(parseInt(id));
  return (
    <div>
      <PracticeCard question={questionDets} />
    </div>
  );
};

export default PracticeQuestionPage;
