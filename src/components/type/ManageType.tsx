"use client";


import { toast } from "sonner";
import React from "react";
import ManageContainer from "../ui/manage-container";
import { useProfile } from "~/components/profile-provider";
import { observer, Memo, useObservable } from "@legendapp/state/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import type { QuestionType, Organization } from "~/server/db/schema";
import { Button } from "~/components/ui/button";
import { hasPermission } from "~/server/auth/permissions";
import { deleteTypeAction } from "~/actions/questionTypes";
import TypeDialog from "./TypeDialog";
import { ConfirmDeleteButton } from "~/components/ui/confirm-delete-button";
import { Pencil, Plus } from "lucide-react";

const ManageType = ({
  id,
  userQuestionTypes,
  userOrgs,
}: {
  id?: string;
  userQuestionTypes: QuestionType[];
  userOrgs: Organization[];
}) => {
    const user$ = useProfile();
  const userQuestionTypes$ = useObservable<QuestionType[]>(userQuestionTypes);
  const userOrgs$ = useObservable<Organization[]>(userOrgs);

  const deleteType = (typeId: number | undefined) => {
    if (!typeId) return;
    deleteTypeAction(typeId)
      .then((res) => {
        if (res?.success && "type" in res) {
          const userQTypes = userQuestionTypes$.get();
          const typeIdx = userQTypes.findIndex(
            (type) => type.id === res.type?.id,
          );
          userQuestionTypes$[typeIdx]?.delete();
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
    <ManageContainer heading="Manage Question Types" id={id}>
      <Memo>
        {() =>
          userQuestionTypes$.get().map(
            (qType) =>
              hasPermission(user$.get(), "types", "view", qType) && (
                <Card key={qType.id} data-testid="manage-card">
                  <CardHeader>
                    <CardTitle>{qType.name}</CardTitle>
                    <CardDescription>{qType.desc}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p>
                      {
                        userOrgs$
                          .get()
                          .find((org) => org.id === qType.organizationId)
                          ?.uniqueName
                      }
                    </p>
                  </CardContent>
                  <CardFooter>
                    <div className="flex w-full items-center justify-between space-x-1">
                      {qType.visibility}
                      <div>
                        {hasPermission(
                          user$.get(),
                          "types",
                          "update",
                          qType,
                        ) && (
                          <TypeDialog
                            action="update"
                            qType={qType}
                            userQuestionTypes$={userQuestionTypes$}
                            userOrgs$={userOrgs$}
                          >
                            <Button
                              variant={"ghost"}
                              data-testid="edit-btn"
                              aria-label={`Edit question type ${qType.name}`}
                            >
                              <Pencil width={20} />
                            </Button>
                          </TypeDialog>
                        )}
                        {hasPermission(
                          user$.get(),
                          "types",
                          "delete",
                          qType,
                        ) && (
                          <ConfirmDeleteButton
                            label={`question type ${qType.name}`}
                            onDelete={() => deleteType(qType.id)}
                          />
                        )}
                      </div>
                    </div>
                  </CardFooter>
                </Card>
              ),
          )
        }
      </Memo>
      <Memo>
        {() => (
          <TypeDialog
            action="create"
            userQuestionTypes$={userQuestionTypes$}
            userOrgs$={userOrgs$}
          >
            <Card>
              <Button
                className="h-full w-full"
                data-testid="create-btn"
                aria-label="Create question type"
              >
                <Plus />
              </Button>
            </Card>
          </TypeDialog>
        )}
      </Memo>
    </ManageContainer>
  );
};

export default observer(ManageType);
