// Server-only module: imported by server components and actions.
// Deliberately NOT marked "use server" — these helpers must not become
// network-callable endpoints (see docs/codebase/ARCHITECTURE.md).
import { db } from "~/server/db";
import {
  type Set,
  type QuestionType,
  type Level,
  type SetSelect,
  type Question,
  organizations,
  questions,
  levels,
  types,
  sets,
} from "~/server/db/schema";
import { asc, eq } from "drizzle-orm";
import {
  type QuestionSummary,
  type Visibility,
  type QuestionTime,
} from "~/lib/types";

/***********Question******* */

export const getQuestionById = async (id: number) => {
  return (await db.query.questions.findFirst({
    where: (questions, { eq }) => eq(questions.id, id),
  })) as Question;
};

export const getAllQuestions = async () => {
  return (await db.query.questions.findMany({
    orderBy: (questions, { asc }) => [
      asc(questions.number),
      asc(questions.id),
    ],
  })) as Question[];
};

const htmlToPreview = (html: string | null | undefined) =>
  (html ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Question cards for practice/home grids, ordered by question number. Joins
 * the display names and deliberately omits `answer` so solutions never end up
 * in the client payload.
 */
export const getQuestionSummaries = async (): Promise<QuestionSummary[]> => {
  const rows = await db
    .select({
      id: questions.id,
      number: questions.number,
      desc: questions.desc,
      question: questions.question,
      setName: sets.name,
      typeName: types.name,
      levelName: levels.name,
    })
    .from(questions)
    .leftJoin(sets, eq(questions.setid, sets.id))
    .leftJoin(types, eq(questions.typeid, types.id))
    .leftJoin(levels, eq(questions.levelid, levels.id))
    .orderBy(asc(questions.number), asc(questions.id));

  return rows.map(({ question, ...row }) => ({
    ...row,
    desc: htmlToPreview(question) || row.desc,
  }));
};

export const getSetById = async (id: number) => {
  return await db.query.sets.findFirst({
    where: (sets, { eq }) => eq(sets.id, id),
  });
};

export const getTypeById = async (id: number) => {
  return await db.query.types.findFirst({
    where: (types, { eq }) => eq(types.id, id),
  });
};

export const getLevelById = async (id: number) => {
  return await db.query.levels.findFirst({
    where: (levels, { eq }) => eq(levels.id, id),
  });
};

export const getAllQuestionsForUser = async (userId: string) => {
  return (await db
    .select({
      id: questions.id,
      number: questions.number,
      question: questions.question,
      answer: questions.answer,
      levelid: questions.levelid,
      setid: questions.setid,
      typeid: questions.typeid,
      organizationId: questions.organizationId,
    })
    .from(questions)
    .where(eq(questions.createdBy, userId))) as Question[];
};

export const getLastQuestionInSet = async (setid: number) => {
  return (await db.query.questions.findFirst({
    where: (questions, { eq }) => eq(questions.setid, setid),
    orderBy: (questions, { desc }) => desc(questions.number),
  })) as Question;
};

export const createQuestion = async (
  number: number,
  question: string,
  desc: string,
  answer: string,
  levelid: number,
  setid: number,
  typeid: number,
  userId: string,
  time?: QuestionTime,
) => {
  try {
    // Denormalize the owning organization from the set for permission checks
    const targetSet = await getSetById(setid);
    const res = await db
      .insert(questions)
      .values({
        number,
        question,
        desc,
        answer,
        levelid,
        setid,
        typeid,
        organizationId: targetSet?.organizationId,
        createdBy: userId,
        time,
      })
      .returning();
    if (res[0]) {
      return {
        success: true,
        message: `Question ${number} Created Successfully`,
        question: res[0] as Question,
      };
    } else {
      const qExist = await db.query.questions.findFirst({
        where: (questions, { eq, and }) =>
          and(eq(questions.setid, setid), eq(questions.number, number)),
      });

      if (qExist) {
        return {
          success: false,
          message: `Question ${number} already exist`,
        };
      } else {
        return {
          success: false,
          message: `Error Creating Question ${number}!`,
        };
      }
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    const qExist = await db.query.questions.findFirst({
      where: (questions, { eq, and }) =>
        and(eq(questions.setid, setid), eq(questions.number, number)),
    });

    if (qExist) {
      return {
        success: false,
        message: `Question ${number} already exist. Error: ${errorMessage}`,
      };
    } else {
      return {
        success: false,
        message: `Error Creating Question ${number}! Error: ${errorMessage}`,
      };
    }
  }
};

export const updateQuestion = async (
  id: number,
  number: number,
  question: string,
  desc: string,
  answer: string,
  levelid: number,
  setid: number,
  typeid: number,
  time?: QuestionTime,
) => {
  try {
    // Keep the denormalized organizationId in sync when the question moves sets
    const targetSet = await getSetById(setid);
    const res = await db
      .update(questions)
      .set({
        number,
        question,
        desc,
        answer,
        levelid,
        setid,
        typeid,
        organizationId: targetSet?.organizationId,
        time,
      })
      .where(eq(questions.id, id))
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Question ${number} Updated Successfully`,
        question: res[0] as Question,
      };
    } else {
      return {
        success: false,
        message: `Error Updating Question ${number}!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Updating Question ${number}!. Error: ${errorMessage}`,
    };
  }
};

export const deleteQuestion = async (id: number) => {
  try {
    const res = await db
      .delete(questions)
      .where(eq(questions.id, id))
      .returning();
    if (res[0]) {
      return {
        success: true,
        message: `Question ${res[0].number} Deleted Successfully`,
        question: res[0] as Question,
      };
    } else {
      return {
        success: false,
        message: `Question with id: ${id} not found!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Deleting Question with id: ${id}!. Error: ${errorMessage}`,
    };
  }
};

/************Set******* */
export const getAllSets = async () => {
  return (await db.query.sets.findMany()) as SetSelect[];
};

export const getAllSetsForUser = async (userId: string) => {
  return (await db
    .select({
      id: sets.id,
      name: sets.name,
      desc: sets.desc,
      time: sets.time,
      visibility: sets.visibility,
      createdBy: sets.createdBy,
      organizationId: sets.organizationId,
    })
    .from(sets)
    .where(eq(sets.createdBy, userId))) as SetSelect[];
};

export const getSetsByOrgUniqueName = async (orgUniqueName: string) => {
  return (await db
    .select({
      id: sets.id,
      name: sets.name,
      desc: sets.desc,
      time: sets.time,
      visibility: sets.visibility,
      createdBy: sets.createdBy,
    })
    .from(sets)
    .innerJoin(organizations, eq(organizations.id, sets.organizationId))
    .where(eq(organizations.uniqueName, orgUniqueName))) as SetSelect[];
};

export const getSetsByOrgId = async (orgId: number) => {
  return (await db.query.sets.findMany({
    where: (sets, { eq }) => eq(sets.organizationId, orgId),
  })) as SetSelect[];
};

export const createSet = async (
  name: string,
  organizationId: number | undefined,
  visibility: Visibility,
  userId: string,
  desc?: string,
  time?: QuestionTime,
) => {
  try {
    const res = await db
      .insert(sets)
      .values({
        name,
        desc,
        time,
        organizationId: organizationId ?? null,
        visibility,
        createdBy: userId,
      })
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Question Set ${name} Created Successfully`,
        set: res[0] as Set,
      };
    } else {
      const setExist = await db.query.sets.findFirst({
        where: (sets, { eq, and, isNull }) =>
          and(
            eq(sets.name, name),
            organizationId == null
              ? isNull(sets.organizationId)
              : eq(sets.organizationId, organizationId),
          ),
      });

      if (setExist) {
        return {
          success: false,
          message: `Question Set ${name} already exist`,
        };
      } else {
        return {
          success: false,
          message: `Error Creating Question Set ${name}!`,
        };
      }
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    const setExist = await db.query.sets.findFirst({
      where: (sets, { eq, and, isNull }) =>
        and(
          eq(sets.name, name),
          organizationId == null
            ? isNull(sets.organizationId)
            : eq(sets.organizationId, organizationId),
        ),
    });

    if (setExist) {
      return {
        success: false,
        message: `Question Set ${name} already exist. Error: ${errorMessage}`,
      };
    } else {
      return {
        success: false,
        message: `Error Creating Question Set ${name}! Error: ${errorMessage}`,
      };
    }
  }
};

export const updateSet = async (
  id: number,
  name: string,
  desc?: string,
  time?: QuestionTime,
  visibility?: Visibility,
  organizationId?: number,
) => {
  try {
    const res = await db
      .update(sets)
      .set({ name, desc, time, visibility, organizationId })
      .where(eq(sets.id, id))
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Question Set ${name} Updated Successfully`,
        set: res[0] as Set,
      };
    } else {
      return {
        success: false,
        message: `Error Updating Question Set ${name}!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Updating Question Set ${name}! Error: ${errorMessage}`,
    };
  }
};

export const deleteSet = async (id: number) => {
  try {
    const res = await db.delete(sets).where(eq(sets.id, id)).returning();
    if (res[0]) {
      return {
        success: true,
        message: `Question Set ${res[0].name} Deleted Successfully`,
        set: res[0] as Set,
      };
    } else {
      return {
        success: false,
        message: `Question Set with id: ${id} not found!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Deleting Question Set with id: ${id}! Error: ${errorMessage}`,
    };
  }
};

/***********Type************ */

export const getAllTypes = async () => {
  return (await db.query.types.findMany()) as QuestionType[];
};

export const getAllTypesForUser = async (userId: string) => {
  return (await db
    .select({
      id: types.id,
      name: types.name,
      desc: types.desc,
      visibility: types.visibility,
      createdBy: types.createdBy,
      organizationId: types.organizationId,
    })
    .from(types)
    .where(eq(types.createdBy, userId))) as QuestionType[];
};

export const createType = async (
  name: string,
  organizationId: number | undefined,
  visibility: Visibility,
  userId: string,
  desc?: string,
) => {
  try {
    const res = await db
      .insert(types)
      .values({
        name,
        desc,
        organizationId: organizationId ?? null,
        visibility,
        createdBy: userId,
      })
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Question Type ${name} Created Successfully`,
        type: res[0] as QuestionType,
      };
    } else {
      const typeExist = await db.query.types.findFirst({
        where: (types, { eq, and, isNull }) =>
          and(
            eq(types.name, name),
            organizationId == null
              ? isNull(types.organizationId)
              : eq(types.organizationId, organizationId),
          ),
      });

      if (typeExist) {
        return {
          success: false,
          message: `Question Type ${name} already exist`,
        };
      } else {
        return {
          success: false,
          message: `Error Creating Question Type ${name}!`,
        };
      }
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    const typeExist = await db.query.types.findFirst({
      where: (types, { eq, and, isNull }) =>
        and(
          eq(types.name, name),
          organizationId == null
            ? isNull(types.organizationId)
            : eq(types.organizationId, organizationId),
        ),
    });

    if (typeExist) {
      return {
        success: false,
        message: `Question Type ${name} already exist. Error: ${errorMessage}`,
      };
    } else {
      return {
        success: false,
        message: `Error Creating Question Type ${name}! Error: ${errorMessage}`,
      };
    }
  }
};

export const updateType = async (
  id: number,
  name: string,
  desc?: string,
  visibility?: Visibility,
  organizationId?: number,
) => {
  try {
    const res = await db
      .update(types)
      .set({ name, desc, visibility, organizationId })
      .where(eq(types.id, id))
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Question Type ${name} Updated Successfully`,
        type: res[0] as QuestionType,
      };
    } else {
      return {
        success: false,
        message: `Error Updating Question Type ${name}!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Updating Question Type ${name}! Error: ${errorMessage}`,
    };
  }
};

export const deleteType = async (id: number) => {
  try {
    const res = await db.delete(types).where(eq(types.id, id)).returning();
    if (res[0]) {
      return {
        success: true,
        message: `Question type ${res[0].name} Deleted Successfully`,
        type: res[0] as QuestionType,
      };
    } else {
      return {
        success: false,
        message: `Question Type with id: ${id} not found!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Deleting Question Type with id: ${id}! Error: ${errorMessage}`,
    };
  }
};

/***********Level************ */

export const getAllLevels = async () => {
  return (await db.query.levels.findMany()) as Level[];
};

export const getAllLevelsForUser = async (userId: string) => {
  return (await db
    .select({
      id: levels.id,
      name: levels.name,
      desc: levels.desc,
      visibility: levels.visibility,
      createdBy: levels.createdBy,
      organizationId: levels.organizationId,
    })
    .from(levels)
    .where(eq(levels.createdBy, userId))) as Level[];
};

export const createLevel = async (
  name: string,
  organizationId: number | undefined,
  visibility: Visibility,
  userId: string,
  desc?: string,
) => {
  try {
    const res = await db
      .insert(levels)
      .values({
        name,
        desc,
        organizationId: organizationId ?? null,
        visibility,
        createdBy: userId,
      })
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Level ${name} Created Successfully`,
        level: res[0] as Level,
      };
    } else {
      const levelExist = await db.query.levels.findFirst({
        where: (levels, { eq, and, isNull }) =>
          and(
            eq(levels.name, name),
            organizationId == null
              ? isNull(levels.organizationId)
              : eq(levels.organizationId, organizationId),
          ),
      });

      if (levelExist) {
        return {
          success: false,
          message: `Level ${name} already exist`,
        };
      } else {
        return {
          success: false,
          message: `Error Creating Level ${name}!`,
        };
      }
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    const levelExist = await db.query.levels.findFirst({
      where: (levels, { eq, and, isNull }) =>
        and(
          eq(levels.name, name),
          organizationId == null
            ? isNull(levels.organizationId)
            : eq(levels.organizationId, organizationId),
        ),
    });

    if (levelExist) {
      return {
        success: false,
        message: `Level ${name} already exist. Error: ${errorMessage}`,
      };
    } else {
      return {
        success: false,
        message: `Error Creating Level ${name}! Error: ${errorMessage}`,
      };
    }
  }
};

export const updateLevel = async (
  id: number,
  name: string,
  desc?: string,
  visibility?: Visibility,
  organizationId?: number,
) => {
  try {
    const res = await db
      .update(levels)
      .set({ name, desc, visibility, organizationId })
      .where(eq(levels.id, id))
      .returning();

    if (res[0]) {
      return {
        success: true,
        message: `Level ${name} Updated Successfully`,
        level: res[0] as Level,
      };
    } else {
      return {
        success: false,
        message: `Error Updating Level ${name}!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Updating Level ${name}! Error: ${errorMessage}`,
    };
  }
};

export const deleteLevel = async (id: number) => {
  try {
    const res = await db.delete(levels).where(eq(levels.id, id)).returning();
    if (res[0]) {
      return {
        success: true,
        message: `Level ${res[0].name} Deleted Successfully`,
        level: res[0] as Level,
      };
    } else {
      return {
        success: false,
        message: `Level with id: ${id} not found!`,
      };
    }
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    return {
      success: false,
      message: `Error Deleting Level with id: ${id}! Error: ${errorMessage}`,
    };
  }
};
