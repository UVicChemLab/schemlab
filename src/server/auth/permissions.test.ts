import { describe, expect, it } from "vitest";
import { hasPermission } from "./permissions";
import { type ExtendedUser, Role, Visibility } from "~/lib/types";
import type { Organization, Question, Set } from "~/server/db/schema";

function makeUser(
  id: string,
  orgRoles: ExtendedUser["orgRoles"],
): ExtendedUser {
  return {
    id,
    name: `User ${id}`,
    email: `${id}@example.com`,
    isOAuth: false,
    isTwoFactorEnabled: false,
    orgRoles,
    currentOrgRole: orgRoles[0]!,
  };
}

const orgMember = (org: string, role: Role) => ({
  organizationUniqueName: org,
  roleName: role,
});

const orgRow = (id: number, createdBy: string): Organization => ({
  id,
  uniqueName: `org-${id}`,
  name: `Org ${id}`,
  createdBy,
  createdAt: new Date(),
});

const questionRow = (id: number, createdBy: string): Question => ({
  id,
  number: 1,
  question: "<p>q</p>",
  answer: "CCO",
  levelid: 1,
  typeid: 1,
  setid: 1,
  createdBy,
  time: { hours: 0, minutes: 1, seconds: 0 },
});

const setRow = (id: number, createdBy: string): Set => ({
  id,
  name: `Set ${id}`,
  visibility: Visibility.PUBLIC,
  organizationId: 1,
  createdBy,
  time: { hours: 0, minutes: 0, seconds: 0 },
});

describe("hasPermission", () => {
  it("grants admin every action on every resource", () => {
    const admin = makeUser("admin-1", [orgMember("ChemPuzz", Role.ADMIN)]);
    for (const resource of [
      "organizations",
      "sets",
      "types",
      "levels",
      "questions",
    ] as const) {
      for (const action of ["view", "create", "update", "delete"] as const) {
        expect(
          hasPermission(admin, resource, action, questionRow(1, "someone")),
        ).toBe(true);
      }
    }
  });

  it("allows org admins to update and delete their own sets but not others'", () => {
    const orgAdmin = makeUser("creator", [
      orgMember("ChemPuzz", Role.ORGADMIN),
    ]);
    const ownSet = setRow(1, "creator");
    const otherSet = setRow(2, "someone-else");

    expect(hasPermission(orgAdmin, "sets", "update", ownSet)).toBe(true);
    expect(hasPermission(orgAdmin, "sets", "delete", ownSet)).toBe(true);
    expect(hasPermission(orgAdmin, "sets", "update", otherSet)).toBe(false);
    expect(hasPermission(orgAdmin, "sets", "delete", otherSet)).toBe(false);
  });

  it("restricts question update/delete to the creator for non-admin roles", () => {
    const instructor = makeUser("creator", [
      orgMember("ChemPuzz", Role.INSTRUCTOR),
    ]);
    const student = makeUser("student-1", [orgMember("ChemPuzz", Role.STUDENT)]);
    const ownQuestion = questionRow(1, "creator");
    const othersQuestion = questionRow(2, "someone-else");

    expect(hasPermission(instructor, "questions", "update", ownQuestion)).toBe(
      true,
    );
    expect(hasPermission(instructor, "questions", "delete", ownQuestion)).toBe(
      true,
    );
    expect(
      hasPermission(instructor, "questions", "update", othersQuestion),
    ).toBe(false);
    expect(
      hasPermission(instructor, "questions", "delete", othersQuestion),
    ).toBe(false);
    expect(hasPermission(student, "questions", "delete", othersQuestion)).toBe(
      false,
    );
  });

  it("restricts organization view to members for non-admin roles", () => {
    const org = orgRow(1, "creator");
    const member = makeUser("creator", [
      orgMember("org-1", Role.STUDENT),
    ]);
    const outsider = makeUser("outsider", [
      orgMember("other-org", Role.STUDENT),
    ]);

    expect(hasPermission(member, "organizations", "view", org)).toBe(true);
    expect(hasPermission(outsider, "organizations", "view", org)).toBe(false);
  });

  it("allows all roles to join organizations", () => {
    for (const role of [
      Role.ORGADMIN,
      Role.INSTRUCTOR,
      Role.STUDENT,
    ] as const) {
      const user = makeUser("u1", [orgMember("ChemPuzz", role)]);
      expect(hasPermission(user, "organizations", "join")).toBe(true);
    }
  });

  it("denies actions missing from the role definition", () => {
    // students cannot delete organizations
    const student = makeUser("u1", [orgMember("ChemPuzz", Role.STUDENT)]);
    expect(hasPermission(student, "organizations", "delete", orgRow(1, "u1"))).toBe(
      false,
    );
  });

  it("returns false for predicate permissions without data", () => {
    const orgAdmin = makeUser("creator", [
      orgMember("ChemPuzz", Role.ORGADMIN),
    ]);
    expect(hasPermission(orgAdmin, "sets", "update")).toBe(false);
  });
});
