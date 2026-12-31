"use client";


import { toast } from "sonner";
import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { useProfile } from "~/components/profile-provider";
import { type Organization } from "~/server/db/schema";
import { Pencil, Plus } from "lucide-react";
import { hasPermission } from "~/server/auth/permissions";
import OrganizationDialog from "~/components/organization/OrganizationDialog";
import { Button } from "~/components/ui/button";
import { ConfirmDeleteButton } from "~/components/ui/confirm-delete-button";
import { deleteOrganizationAction } from "~/actions/organization";
import { observer, Memo, useObservable } from "@legendapp/state/react";
import { useSession } from "next-auth/react";
import ManageContainer from "../ui/manage-container";

const ManageOrg = ({
  id,
  userOrgs,
}: {
  id?: string;
  userOrgs: Organization[];
}) => {
    const user$ = useProfile();
  const userOrganizations$ = useObservable<Organization[]>(userOrgs);
  const { update } = useSession();

  const deleteOrg = (orgId: number | undefined) => {
    if (!orgId) return;
    deleteOrganizationAction(orgId)
      .then((res) => {
        if (res?.success && "organization" in res) {
          userOrganizations$.set(
            userOrganizations$
              .get()
              .filter((org) => org.id !== res.organization?.id),
          );
          user$.orgRoles.set(
            user$.orgRoles
              .get()
              .filter(
                (orgRole) =>
                  orgRole.organizationUniqueName !==
                  res.organization?.uniqueName,
              ),
          );
          toast.success(res.message);
          update({}).catch(() => undefined);
        } else {
          toast.error(res?.message ?? "Something went wrong");
        }
      })
      .catch(() => {
        toast.error("Something went wrong");
      });
  };

  return (
    <ManageContainer heading="Manage Organizations" id={id}>
      <Memo>
        {() =>
          userOrganizations$.get().map(
            (org) =>
              hasPermission(user$.peek(), "organizations", "view", org) && (
                <Card key={org.id} data-testid="manage-card">
                  <CardHeader>
                    <CardTitle>{org.uniqueName}</CardTitle>
                    <CardDescription>{org.name}</CardDescription>
                  </CardHeader>
                  <CardContent>{org.desc}</CardContent>
                  <CardFooter>
                    <div className="flex w-full items-center justify-end space-x-1">
                      {hasPermission(
                        user$.get(),
                        "organizations",
                        "update",
                        org,
                      ) && (
                        <OrganizationDialog
                          action="update"
                          org={org}
                          user$={user$}
                          userOrganizations$={userOrganizations$}
                        >
                          <Button
                            variant={"ghost"}
                            data-testid="edit-btn"
                            aria-label={`Edit organization ${org.uniqueName}`}
                          >
                            <Pencil width={10} />
                          </Button>
                        </OrganizationDialog>
                      )}
                      {hasPermission(
                        user$.get(),
                        "organizations",
                        "delete",
                        org,
                      ) && (
                        <ConfirmDeleteButton
                          label={`organization ${org.uniqueName}`}
                          onDelete={() => deleteOrg(org.id)}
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
          <OrganizationDialog
            action="create"
            user$={user$}
            userOrganizations$={userOrganizations$}
          >
            <Card>
              <Button
                className="h-full w-full"
                data-testid="create-btn"
                aria-label="Create organization"
              >
                <Plus />
              </Button>
            </Card>
          </OrganizationDialog>
        )}
      </Memo>
    </ManageContainer>
  );
};

export default observer(ManageOrg);
