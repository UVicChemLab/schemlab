"use client";

import { toast } from "sonner";
import React from "react";
import { useProfile } from "~/components/profile-provider";
import { Memo, useObservable } from "@legendapp/state/react";
import { type Question } from "~/server/db/schema";
import ManageContainer from "../ui/manage-container";
import { hasPermission } from "~/server/auth/permissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { ConfirmDeleteButton } from "~/components/ui/confirm-delete-button";
import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { deleteQuestionAction } from "~/actions/question";

const QUESTION_ROUTE = "/app/question";

const ManageQuestion = ({
  id,
  userQuestions,
}: {
  id: string;
  userQuestions: Question[];
}) => {
  const user$ = useProfile();
  const userQuestions$ = useObservable<Question[]>(userQuestions);

  const deleteQuestion = async (questionId: number | undefined) => {
    if (!questionId) return;
    deleteQuestionAction(questionId)
      .then((res) => {
        if (res?.success && "question" in res) {
          userQuestions$.set(
            userQuestions$
              .get()
              .filter((question) => question.id !== res.question?.id),
          );
          toast.success(res.message);
        } else {
          toast.error(res?.message ?? "Something went wrong");
        }
      })
      .catch(() => {
        toast.error("Something went wrong");
      });
  };

  return (
    <ManageContainer heading="Manage Questions" id={id}>
      <Memo>
        {() =>
          userQuestions$.get().map(
            (question) =>
              hasPermission(user$.get(), "questions", "view", question) && (
                <Card key={question.id} data-testid="manage-card">
                  <CardHeader>
                    <CardTitle>{question.number}</CardTitle>
                    <CardDescription>{question.desc ?? ""}</CardDescription>
                  </CardHeader>
                  <CardContent></CardContent>
                  <CardFooter>
                    <div className="flex gap-2">
                      {hasPermission(
                        user$.get(),
                        "questions",
                        "update",
                        question,
                      ) && (
                        <Button
                          variant={"ghost"}
                          asChild
                          data-testid="edit-btn"
                          aria-label={`Edit question ${question.number}`}
                        >
                          <Link
                            href={`${QUESTION_ROUTE}?action=update&question=${question.id}`}
                          >
                            <Pencil width={20} />
                          </Link>
                        </Button>
                      )}
                      {hasPermission(
                        user$.get(),
                        "questions",
                        "delete",
                        question,
                      ) && (
                        <ConfirmDeleteButton
                          label={`question ${question.number}`}
                          onDelete={() => deleteQuestion(question.id)}
                        />
                      )}
                    </div>
                  </CardFooter>
                </Card>
              ),
          )
        }
      </Memo>
      <Memo>
        {() => (
          <Card>
            <Button
              className="h-full w-full"
              asChild
              data-testid="create-btn"
              aria-label="Create question"
            >
              <Link href={`${QUESTION_ROUTE}?action=create`}>
                <Plus />
              </Link>
            </Button>
          </Card>
        )}
      </Memo>
    </ManageContainer>
  );
};

export default ManageQuestion;
