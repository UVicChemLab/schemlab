import { beforeEach, describe, expect, it, vi } from "vitest";
import { Role, type ExtendedUser } from "~/lib/types";

const {
  getQuestionByIdMock,
  getLastQuestionInSetMock,
  createQuestionMock,
  updateQuestionMock,
  deleteQuestionMock,
} = vi.hoisted(() => ({
  getQuestionByIdMock: vi.fn(),
  getLastQuestionInSetMock: vi.fn(),
  createQuestionMock: vi.fn(),
  updateQuestionMock: vi.fn(),
  deleteQuestionMock: vi.fn(),
}));

vi.mock("~/server/db/calls/crud", () => ({
  getQuestionById: getQuestionByIdMock,
  getLastQuestionInSet: getLastQuestionInSetMock,
  createQuestion: createQuestionMock,
  updateQuestion: updateQuestionMock,
  deleteQuestion: deleteQuestionMock,
}));

vi.mock("~/actions/profile", () => ({
  getCurrentUser: vi.fn(),
}));

import {
  checkQuestionAnswerAction,
  createQuestionAction,
  deleteQuestionAction,
  getQuestionSolutionAction,
  updateQuestionAction,
} from "./question";
import { getCurrentUser } from "~/actions/profile";

const mockGetCurrentUser = vi.mocked(getCurrentUser);

function makeUser(id: string, role: Role, organizationId = 1): ExtendedUser {
  const orgRole = {
    organizationId,
    organizationUniqueName: `org-${organizationId}`,
    roleName: role,
  };
  return {
    id,
    name: `User ${id}`,
    email: `${id}@example.com`,
    isOAuth: false,
    isTwoFactorEnabled: false,
    orgRoles: [orgRole],
    currentOrgRole: orgRole,
  };
}

const ownQuestion = {
  id: 4,
  number: 1,
  question: "<p>Draw ethanol</p>",
  answer: "CCO",
  levelid: 1,
  typeid: 1,
  setid: 1,
  organizationId: 1,
  createdBy: "creator-1",
  time: { hours: 0, minutes: 1, seconds: 0 },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createQuestionAction", () => {
  const values = {
    number: "",
    question: "<p>Draw ethanol</p>",
    answer: "CCO",
    level: "1",
    type: "1",
    set: "1",
  };

  it("rejects unauthenticated callers", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const result = await createQuestionAction(values);
    expect(result).toEqual({ success: false, message: "Unauthorized" });
    expect(createQuestionMock).not.toHaveBeenCalled();
  });

  it("creates a question for an authenticated user with the next number", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("creator-1", Role.STUDENT));
    getLastQuestionInSetMock.mockResolvedValue({ ...ownQuestion, number: 3 });
    createQuestionMock.mockResolvedValue({ success: true, message: "ok" });

    const result = await createQuestionAction(values);

    expect(result).toEqual({ success: true, message: "ok" });
    expect(createQuestionMock).toHaveBeenCalledWith(
      4,
      values.question,
      expect.any(String),
      "CCO",
      1,
      1,
      1,
      "creator-1",
    );
  });
});

describe("updateQuestionAction", () => {
  const values = {
    number: "1",
    question: "<p>Updated</p>",
    answer: "CC(O)O",
    level: "1",
    type: "1",
    set: "1",
  };

  it("rejects unauthenticated callers", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    getQuestionByIdMock.mockResolvedValue(ownQuestion);

    const result = await updateQuestionAction(values, 4);

    expect(result).toEqual({ success: false, message: "Unauthorized" });
    expect(updateQuestionMock).not.toHaveBeenCalled();
  });

  it("denies users who are not the question creator", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("other-user", Role.INSTRUCTOR));
    getQuestionByIdMock.mockResolvedValue(ownQuestion);

    const result = await updateQuestionAction(values, 4);

    expect(result).toEqual({
      success: false,
      message: "You don't have permission to update this question",
    });
    expect(updateQuestionMock).not.toHaveBeenCalled();
  });

  it("allows the creator to update", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("creator-1", Role.INSTRUCTOR));
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    updateQuestionMock.mockResolvedValue({ success: true, message: "ok" });

    const result = await updateQuestionAction(values, 4);

    expect(result).toEqual({ success: true, message: "ok" });
    expect(updateQuestionMock).toHaveBeenCalled();
  });

  it("allows admins to update any question", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("admin-1", Role.ADMIN));
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    updateQuestionMock.mockResolvedValue({ success: true, message: "ok" });

    const result = await updateQuestionAction(values, 4);

    expect(result).toEqual({ success: true, message: "ok" });
  });
});

describe("deleteQuestionAction", () => {
  it("rejects unauthenticated callers", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const result = await deleteQuestionAction(4);

    expect(result).toEqual({ success: false, message: "Unauthorized" });
    expect(deleteQuestionMock).not.toHaveBeenCalled();
  });

  it("denies non-creator students", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("student-1", Role.STUDENT));
    getQuestionByIdMock.mockResolvedValue(ownQuestion);

    const result = await deleteQuestionAction(4);

    expect(result).toEqual({
      success: false,
      message: "You don't have permission to delete this question",
    });
    expect(deleteQuestionMock).not.toHaveBeenCalled();
  });

  it("allows the creator to delete", async () => {
    mockGetCurrentUser.mockResolvedValue(makeUser("creator-1", Role.ORGADMIN));
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    deleteQuestionMock.mockResolvedValue({ success: true, message: "ok" });

    const result = await deleteQuestionAction(4);

    expect(result).toEqual({ success: true, message: "ok" });
    expect(deleteQuestionMock).toHaveBeenCalledWith(4);
  });

  it("allows an orgAdmin of the owning organization to delete someone else's question", async () => {
    mockGetCurrentUser.mockResolvedValue(
      makeUser("org-admin-1", Role.ORGADMIN, 1),
    );
    getQuestionByIdMock.mockResolvedValue(ownQuestion); // organizationId 1, created by creator-1
    deleteQuestionMock.mockResolvedValue({ success: true, message: "ok" });

    const result = await deleteQuestionAction(4);

    expect(result).toEqual({ success: true, message: "ok" });
    expect(deleteQuestionMock).toHaveBeenCalledWith(4);
  });

  it("denies an orgAdmin from another organization", async () => {
    mockGetCurrentUser.mockResolvedValue(
      makeUser("org-admin-2", Role.ORGADMIN, 2),
    );
    getQuestionByIdMock.mockResolvedValue(ownQuestion); // organizationId 1

    const result = await deleteQuestionAction(4);

    expect(result).toEqual({
      success: false,
      message: "You don't have permission to delete this question",
    });
    expect(deleteQuestionMock).not.toHaveBeenCalled();
  });
});

describe("checkQuestionAnswerAction", () => {
  it("returns correct=true for the exact answer", async () => {
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    const result = await checkQuestionAnswerAction(4, "CCO");
    expect(result).toEqual({ correct: true });
  });

  it("returns correct=false for a wrong answer", async () => {
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    const result = await checkQuestionAnswerAction(4, "CCC");
    expect(result).toEqual({ correct: false });
  });

  it("errors for an unknown question", async () => {
    getQuestionByIdMock.mockResolvedValue(undefined);
    const result = await checkQuestionAnswerAction(999, "CCO");
    expect(result).toEqual({ error: "Question not found" });
  });
});

describe("getQuestionSolutionAction", () => {
  it("returns the stored solution", async () => {
    getQuestionByIdMock.mockResolvedValue(ownQuestion);
    const result = await getQuestionSolutionAction(4);
    expect(result).toEqual({ answer: "CCO" });
  });

  it("errors for an unknown question", async () => {
    getQuestionByIdMock.mockResolvedValue(undefined);
    const result = await getQuestionSolutionAction(999);
    expect(result).toEqual({ error: "Question not found" });
  });
});
