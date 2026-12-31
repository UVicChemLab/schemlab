"use server";

import type * as z from "zod";
import type { SetSchema } from "~/lib/formSchemas";
import {
  getSetById,
  createSet,
  updateSet,
  deleteSet,
} from "~/server/db/calls/crud";
import { getCurrentUser } from "./profile";
import { hasPermission } from "~/server/auth/permissions";

const UNAUTHORIZED = { success: false, message: "Unauthorized" } as const;

// Create a new set
export const createSetAction = async (
  values: z.infer<typeof SetSchema>,
  _?: number,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!hasPermission(user, "sets", "create")) {
    return { success: false, message: "You don't have permission to create sets" };
  }

  return createSet(
    values.name,
    values.organization ? parseInt(values.organization) : undefined,
    values.visibility,
    user.id,
    values.desc,
    values.time,
  );
};

export const updateSetAction = async (values: z.infer<typeof SetSchema>) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const set = await getSetById(values.id);
  if (!set) return { success: false, message: "Question set not found" };
  if (!hasPermission(user, "sets", "update", set)) {
    return { success: false, message: "You don't have permission to update this set" };
  }

  return updateSet(
    values.id,
    values.name,
    values.desc,
    values.time,
    values.visibility,
    values.organization ? parseInt(values.organization) : undefined,
  );
};

export const deleteSetAction = async (setId: number) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const set = await getSetById(setId);
  if (!set) return { success: false, message: "Question set not found" };
  if (!hasPermission(user, "sets", "delete", set)) {
    return { success: false, message: "You don't have permission to delete this set" };
  }

  return deleteSet(setId);
};
