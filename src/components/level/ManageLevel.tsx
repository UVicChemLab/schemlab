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
import type { Level, Organization } from "~/server/db/schema";
import { Button } from "~/components/ui/button";
import { hasPermission } from "~/server/auth/permissions";
import { deleteLevelAction } from "~/actions/level";
import LevelDialog from "./LevelDialog";
import { ConfirmDeleteButton } from "~/components/ui/confirm-delete-button";
import { Pencil, Plus } from "lucide-react";

const ManageLevel = ({
  id,
  userLevels,
  userOrgs,
}: {
  id?: string;
  userLevels: Level[];
  userOrgs: Organization[];
}) => {
    const user$ = useProfile();
  const userLevels$ = useObservable<Level[]>(userLevels);
  const userOrgs$ = useObservable<Organization[]>(userOrgs);

  const deleteLevel = (levelId: number | undefined) => {
    if (!levelId) return;
    deleteLevelAction(levelId)
      .then((res) => {
        if (res?.success && "level" in res) {
          const userLevels = userLevels$.get();
          const levelIdx = userLevels.findIndex(
            (level) => level.id === res.level?.id,
          );
          userLevels$[levelIdx]?.delete();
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
    <ManageContainer heading="Manage Levels" id={id}>
      <Memo>
        {() =>
          userLevels$.get().map(
            (level) =>
              hasPermission(user$.get(), "levels", "view", level) && (
                <Card key={level.id} data-testid="manage-card">
                  <CardHeader>
                    <CardTitle>{level.name}</CardTitle>
                    <CardDescription>{level.desc}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p>
                      {
                        userOrgs$
                          .get()
                          .find((org) => org.id === level.organizationId)
                          ?.uniqueName
                      }
                    </p>
                  </CardContent>
                  <CardFooter>
                    <div className="flex w-full items-center justify-between space-x-1">
                      {level.visibility}
                      <div>
                        {hasPermission(
                          user$.get(),
                          "levels",
                          "update",
                          level,
                        ) && (
                          <LevelDialog
                            action="update"
                            level={level}
                            userLevels$={userLevels$}
                            userOrgs$={userOrgs$}
                          >
                            <Button
                              variant={"ghost"}
                              data-testid="edit-btn"
                              aria-label={`Edit level ${level.name}`}
                            >
                              <Pencil width={20} />
                            </Button>
                          </LevelDialog>
                        )}
                        {hasPermission(
                          user$.get(),
                          "levels",
                          "delete",
                          level,
                        ) && (
                          <ConfirmDeleteButton
                            label={`level ${level.name}`}
                            onDelete={() => deleteLevel(level.id)}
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
          <LevelDialog
            action="create"
            userLevels$={userLevels$}
            userOrgs$={userOrgs$}
          >
            <Card>
              <Button
                className="h-full w-full"
                data-testid="create-btn"
                aria-label="Create level"
              >
                <Plus />
              </Button>
            </Card>
          </LevelDialog>
        )}
      </Memo>
    </ManageContainer>
  );
};

export default observer(ManageLevel);
