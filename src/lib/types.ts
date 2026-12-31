import type { DefaultSession } from "next-auth";
import type {
  Organization,
  Set,
  QuestionType,
  Level,
  Question,
} from "~/server/db/schema";

export const appName = "ChemPuzz";

export type QuestionTime = {
  hours: number;
  minutes: number;
  seconds: number;
};

/**
 * A question safe to serialize to the client: the answer (SMILES) is stripped so
 * solutions are only ever delivered via the dedicated reveal server action.
 */
export type PracticeQuestion = Omit<Question, "answer">;

/** Safe question card data for list pages (never includes the answer). */
export type QuestionSummary = {
  id: number;
  number: number;
  desc: string | null;
  setName: string | null;
  typeName: string | null;
  levelName: string | null;
};

export enum Role {
  ADMIN = "admin",
  ORGADMIN = "orgAdmin",
  INSTRUCTOR = "instructor",
  STUDENT = "student",
}

export enum Visibility {
  PUBLIC = "public",
  ORGANIZATION = "organization",
  PRIVATE = "private",
}

export type ExtendedUser = {
  id: string;
  isOAuth: boolean;
  isTwoFactorEnabled: boolean;
  orgRoles: OrgRole[];
  currentOrgRole: OrgRole;
} & DefaultSession["user"];

export type OrgRole = {
  /** Owning organization row id; null for the sign-up placeholder role */
  organizationId: number | null;
  organizationUniqueName: string;
  roleName: Role;
};

export const defaultOrgRole = {
  organizationId: null,
  organizationUniqueName: appName,
  roleName: Role.STUDENT,
} as OrgRole;

export type RolesWithPermissions = Record<Role, Partial<{
    [Key in keyof Permissions]: Partial<Record<Permissions[Key]["action"], PermissionCheck<Key>>>;
  }>>;

export type Permissions = {
  organizations: {
    dataType: Organization;
    action: "view" | "create" | "update" | "delete" | "join";
  };
  sets: {
    dataType: Set;
    action: "view" | "create" | "update" | "delete";
  };
  types: {
    dataType: QuestionType;
    action: "view" | "create" | "update" | "delete";
  };
  levels: {
    dataType: Level;
    action: "view" | "create" | "update" | "delete";
  };
  questions: {
    dataType: Question;
    action: "view" | "create" | "update" | "delete";
  };
};

type PermissionCheck<Key extends keyof Permissions> =
  | boolean
  | ((user: ExtendedUser, data: Permissions[Key]["dataType"]) => boolean);
