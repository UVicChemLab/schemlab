"use server";

import type * as z from "zod";
import type { QuestionSchema } from "~/lib/formSchemas";
import { getCurrentUser } from "./profile";
import {
  getLastQuestionInSet,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from "~/server/db/calls/crud";
import { hasPermission } from "~/server/auth/permissions";
import { answersMatch } from "~/server/answer-matching";

const UNAUTHORIZED = { success: false, message: "Unauthorized" } as const;

function getQuestionDescription(question: string) {
  return (
    question
      .replace(/<\/?[^>]+(>|$)/g, " ")
      .replace(/\s+/g, " ")
      .trim() + "..."
  );
}

export async function createQuestionAction(
  values: z.infer<typeof QuestionSchema>,
  _?: number,
) {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!hasPermission(user, "questions", "create")) {
    return { success: false, message: "You don't have permission to create questions" };
  }

  let questionNumber: number;
  const lastQuestion = await getLastQuestionInSet(parseInt(values.set));
  if (!lastQuestion) questionNumber = 1;
  else questionNumber = lastQuestion.number + 1;
  return await createQuestion(
    questionNumber,
    values.question,
    getQuestionDescription(values.question),
    values.answer,
    parseInt(values.level),
    parseInt(values.set),
    parseInt(values.type),
    user.id,
  );
}

export async function updateQuestionAction(
  values: z.infer<typeof QuestionSchema>,
  id?: number,
) {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!id) return { success: false, message: "Missing question id" };

  const question = await getQuestionById(id);
  if (!question) return { success: false, message: "Question not found" };
  if (!hasPermission(user, "questions", "update", question)) {
    return { success: false, message: "You don't have permission to update this question" };
  }

  if (!values.number) {
    return { success: false, message: "Missing question number" };
  }

  return await updateQuestion(
    id,
    parseInt(values.number),
    values.question,
    getQuestionDescription(values.question),
    values.answer,
    parseInt(values.level),
    parseInt(values.set),
    parseInt(values.type),
  );
}

export async function deleteQuestionAction(id: number) {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const question = await getQuestionById(id);
  if (!question) return { success: false, message: "Question not found" };
  if (!hasPermission(user, "questions", "delete", question)) {
    return { success: false, message: "You don't have permission to delete this question" };
  }

  return await deleteQuestion(id);
}

/**
 * Checks a submitted answer against the stored solution. Runs entirely
 * server-side so the answer never has to be serialized to the client.
 */
export async function checkQuestionAnswerAction(
  questionId: number,
  answer: string,
) {
  const question = await getQuestionById(questionId);
  if (answer == null) return { error: "Missing answer" };
  if (!question) return { error: "Question not found" };
  return {
    correct: question.answer
      ? await answersMatch(answer, question.answer)
      : false,
  };
}

/**
 * Returns the stored solution for the solution-reveal flow. Intentionally
 * reachable only after the client has exhausted its attempts (client-tracked,
 * practice-only UX - see docs/codebase/CONCERNS.md).
 */
export async function getQuestionSolutionAction(questionId: number) {
  const question = await getQuestionById(questionId);
  if (!question) return { error: "Question not found" };
  return { answer: question.answer ?? "" };
}
