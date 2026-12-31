"use client";

import { useState, useTransition } from "react";
import { Trash } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";

/**
 * Trash-icon button with a confirmation dialog. Destructive manage actions
 * must never fire on a single click.
 */
export const ConfirmDeleteButton = ({
  onDelete,
  label,
  disabled,
}: {
  onDelete: () => void;
  label: string;
  disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          data-testid="delete-btn"
          disabled={disabled}
          aria-label={`Delete ${label}`}
        >
          <Trash width={10} />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes it. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            data-testid="confirm-delete"
            disabled={isPending}
            onClick={() => {
              startTransition(() => {
                onDelete();
              });
              setOpen(false);
            }}
          >
            {isPending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
