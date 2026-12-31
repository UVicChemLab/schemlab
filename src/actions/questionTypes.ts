"use server";

import type * as z from "zod";
import type { QuestionTypeSchema } from "~/lib/formSchemas";
import {
  getTypeById,
  createType,
  updateType,
  deleteType,
} from "~/server/db/calls/crud";
import { getCurrentUser } from "./profile";
import { hasPermission } from "~/server/auth/permissions";

const UNAUTHORIZED = { success: false, message: "Unauthorized" } as const;

export const createTypeAction = async (
  values: z.infer<typeof QuestionTypeSchema>,
  _?: number,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!hasPermission(user, "types", "create")) {
    return { success: false, message: "You don't have permission to create question types" };
  }

  return createType(
    values.name,
    values.organization ? parseInt(values.organization) : undefined,
    values.visibility,
    user.id,
    values.desc,
  );
};

export const updateTypeAction = async (
  values: z.infer<typeof QuestionTypeSchema>,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const qType = await getTypeById(values.id);
  if (!qType) return { success: false, message: "Question type not found" };
  if (!hasPermission(user, "types", "update", qType)) {
    return { success: false, message: "You don't have permission to update this question type" };
  }

  return updateType(
    values.id,
    values.name,
    values.desc,
    values.visibility,
    values.organization ? parseInt(values.organization) : undefined,
  );
};

export const deleteTypeAction = async (typeId: number) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const qType = await getTypeById(typeId);
  if (!qType) return { success: false, message: "Question type not found" };
  if (!hasPermission(user, "types", "delete", qType)) {
    return { success: false, message: "You don't have permission to delete this question type" };
  }

  return deleteType(typeId);
};
