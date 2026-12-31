import React from "react";
import QuestionCard from "~/components/question/QuestionCard";
import {
  getAllSets,
  getAllTypes,
  getAllLevels,
  getQuestionById,
} from "~/server/db/calls/crud";
import type { Set, QuestionType, Level, Question } from "~/server/db/schema";
import { getCurrentUser } from "~/actions/profile";
import { hasPermission } from "~/server/auth/permissions";

type Params = Promise<{ question?: string }>;

const QuestionPage = async ({ searchParams }: { searchParams: Params }) => {
  const { question } = await searchParams;
  const user = await getCurrentUser();
  if (!user) return null;

  const [allSets, allTypes, allLevels] = await Promise.all([
    getAllSets(),
    getAllTypes(),
    getAllLevels(),
  ]);

  // Offer every set/type/level the user is allowed to manage (own rows plus,
  // for org admins, their organization's rows).
  const userSets: Set[] = allSets.filter((set) =>
    hasPermission(user, "sets", "update", set),
  );
  const userQuestionTypes: QuestionType[] = allTypes.filter((qType) =>
    hasPermission(user, "types", "update", qType),
  );
  const userLevels: Level[] = allLevels.filter((level) =>
    hasPermission(user, "levels", "update", level),
  );

  let questionDets: Question | undefined;
  if (question) {
    questionDets = await getQuestionById(parseInt(question));
    if (
      !questionDets ||
      !hasPermission(user, "questions", "update", questionDets)
    ) {
      return (
        <div className="py-10 text-center text-sm text-muted-foreground">
          Question not found or you do not have permission to edit it.
        </div>
      );
    }
  }

  return (
    <div>
      <QuestionCard
        key={questionDets?.id ?? "new"}
        levels={userLevels}
        sets={userSets}
        qTypes={userQuestionTypes}
        question={questionDets}
      />
    </div>
  );
};

export default QuestionPage;
