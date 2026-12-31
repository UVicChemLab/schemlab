"use server";

import type * as z from "zod";
import type { LevelSchema } from "~/lib/formSchemas";
import {
  getLevelById,
  createLevel,
  updateLevel,
  deleteLevel,
} from "~/server/db/calls/crud";
import { getCurrentUser } from "./profile";
import { hasPermission } from "~/server/auth/permissions";

const UNAUTHORIZED = { success: false, message: "Unauthorized" } as const;

export const createLevelAction = async (
  values: z.infer<typeof LevelSchema>,
  _?: number,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;
  if (!hasPermission(user, "levels", "create")) {
    return { success: false, message: "You don't have permission to create levels" };
  }

  return createLevel(
    values.name,
    values.organization ? parseInt(values.organization) : undefined,
    values.visibility,
    user.id,
    values.desc,
  );
};

export const updateLevelAction = async (
  values: z.infer<typeof LevelSchema>,
) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const level = await getLevelById(values.id);
  if (!level) return { success: false, message: "Level not found" };
  if (!hasPermission(user, "levels", "update", level)) {
    return { success: false, message: "You don't have permission to update this level" };
  }

  return updateLevel(
    values.id,
    values.name,
    values.desc,
    values.visibility,
    values.organization ? parseInt(values.organization) : undefined,
  );
};

export const deleteLevelAction = async (levelId: number) => {
  const user = await getCurrentUser();
  if (!user) return UNAUTHORIZED;

  const level = await getLevelById(levelId);
  if (!level) return { success: false, message: "Level not found" };
  if (!hasPermission(user, "levels", "delete", level)) {
    return { success: false, message: "You don't have permission to delete this level" };
  }

  return deleteLevel(levelId);
};
