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
import type { Set, Organization } from "~/server/db/schema";
import { Button } from "~/components/ui/button";
import { hasPermission } from "~/server/auth/permissions";
import { deleteSetAction } from "~/actions/set";
import SetDialog from "./SetDialog";
import { ConfirmDeleteButton } from "~/components/ui/confirm-delete-button";
import { Pencil, Plus } from "lucide-react";

const ManageSet = ({
  id,
  userSets,
  userOrgs,
}: {
  id?: string;
  userSets: Set[];
  userOrgs: Organization[];
}) => {
    const user$ = useProfile();
  const userSets$ = useObservable<Set[]>(userSets);
  const userOrgs$ = useObservable<Organization[]>(userOrgs);

  const deleteSet = (setId: number | undefined) => {
    if (!setId) return;
    deleteSetAction(setId)
      .then((res) => {
        if (res?.success && "set" in res) {
          const userSets = userSets$.get();
          const setIdx = userSets.findIndex((set) => set.id === res.set?.id);
          userSets$[setIdx]?.delete();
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
    <ManageContainer heading="Manage Question Sets" id={id}>
      <Memo>
        {() =>
          userSets$.get().map(
            (set) =>
              hasPermission(user$.get(), "sets", "view", set) && (
                <Card key={set.id} data-testid="manage-card">
                  <CardHeader>
                    <CardTitle>{set.name}</CardTitle>
                    <CardDescription>{set.desc}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p>
                      {
                        userOrgs$
                          .get()
                          .find((org) => org.id === set.organizationId)
                          ?.uniqueName
                      }
                    </p>
                  </CardContent>
                  <CardFooter>
                    <div className="flex w-full items-center justify-between space-x-1">
                      {set.visibility}
                      <div>
                        {hasPermission(user$.get(), "sets", "update", set) && (
                          <SetDialog
                            action="update"
                            set={set}
                            userSets$={userSets$}
                            userOrgs$={userOrgs$}
                          >
                            <Button
                              variant={"ghost"}
                              data-testid="edit-btn"
                              aria-label={`Edit set ${set.name}`}
                            >
                              <Pencil width={10} />
                            </Button>
                          </SetDialog>
                        )}
                        {hasPermission(user$.get(), "sets", "delete", set) && (
                          <ConfirmDeleteButton
                            label={`set ${set.name}`}
                            onDelete={() => deleteSet(set.id)}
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
          <SetDialog
            action="create"
            userSets$={userSets$}
            userOrgs$={userOrgs$}
          >
            <Card>
              <Button
                className="h-full w-full"
                data-testid="create-btn"
                aria-label="Create question set"
              >
                <Plus />
              </Button>
            </Card>
          </SetDialog>
        )}
      </Memo>
    </ManageContainer>
  );
};

export default observer(ManageSet);
