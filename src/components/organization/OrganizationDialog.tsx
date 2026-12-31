"use client";


import { toast } from "sonner";
import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { capitalize } from "~/lib/utils";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { OrganizationSchema } from "~/lib/formSchemas";
import {
  createOrganizationAction,
  updateOrganizationAction,
} from "~/actions/organization";
import { type Organization } from "~/server/db/schema";
import { Role, type ExtendedUser } from "~/lib/types";
import { type Observable } from "@legendapp/state";
import { useSession } from "next-auth/react";

const OrganizationDialog = ({
  children,
  action,
  org,
  user$,
  userOrganizations$,
}: {
  children: ReactNode;
  action: "create" | "update";
  org?: Organization;
  user$: Observable<ExtendedUser>;
  userOrganizations$: Observable<Organization[]>;
}) => {
  const [open, setOpen] = useState(false);
  const { update } = useSession();
  const organizationForm = useForm<z.infer<typeof OrganizationSchema>>({
    resolver: zodResolver(OrganizationSchema),
    defaultValues: {
      uniqueName: org?.uniqueName ?? "",
      name: org?.name ?? "",
      description: org?.desc ?? "",
      image: org?.image ?? "",
      link: org?.link ?? "",
    },
  });

    function onSubmit(values: z.infer<typeof OrganizationSchema>) {
    const orgAction =
      action === "create" ? createOrganizationAction : updateOrganizationAction;
    // The unique name is disabled when updating, so react-hook-form omits it
    // from the submitted values; fall back to the row being edited.
    const payload =
      action === "update" && org
        ? { ...values, uniqueName: org.uniqueName }
        : values;
    orgAction(payload)
      .then((res) => {
        if (res?.success && "organization" in res) {
          toast.success(res.message);
          if (action === "create") {
            if (res.organization) {
              userOrganizations$.push(res.organization);
              user$.orgRoles.push({
                organizationId: res.organization.id ?? null,
                organizationUniqueName: res.organization.uniqueName,
                roleName: Role.ORGADMIN,
              });
            }
          } else if (res.organization) {
            const userOrgs = userOrganizations$.get();
            const orgIdx = userOrgs.findIndex(
              (org) => org.id === res.organization.id,
            );
            userOrganizations$[orgIdx]?.set(res.organization);
          }
          organizationForm.reset();
          setOpen(false);
          // Refresh the JWT so the navbar org switcher/roles survive reloads.
          update({}).catch(() => undefined);
        } else {
          toast.error(res?.message ?? "Something went wrong");
        }
      })
      .catch(() => {
        toast.error("Something went wrong");
      });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{capitalize(action)} Organization</DialogTitle>
          <DialogDescription>
            {"Please Click save when you're done."}
          </DialogDescription>
        </DialogHeader>
        <Form {...organizationForm}>
          <form onSubmit={organizationForm.handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-4">
              <FormField
                control={organizationForm.control}
                disabled={action === "update"}
                name="uniqueName"
                render={({ field }) => (
                  <FormItem className="mt-4">
                    <FormLabel>Unique Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Org" {...field} />
                    </FormControl>
                    <FormDescription />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={organizationForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="organization" {...field} />
                    </FormControl>
                    <FormDescription />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={organizationForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex flex-row items-center justify-start gap-2">
                      Description
                      <div className="text-sm text-zinc-500 dark:text-zinc-400">
                        (optional)
                      </div>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        className="h-40"
                        placeholder="Description"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={organizationForm.control}
                name="link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex flex-row items-center justify-start gap-2">
                      Link
                      <div className="text-sm text-zinc-500 dark:text-zinc-400">
                        (optional)
                      </div>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} />
                    </FormControl>
                    <FormDescription />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="submit" className="mt-4">
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default OrganizationDialog;
