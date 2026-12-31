import { beforeEach, describe, expect, it, vi } from "vitest";
import { Role } from "~/lib/types";

const {
  getUserByEmailMock,
  createUserMock,
  generateVerificationTokenMock,
  sendVerificationEmailMock,
} = vi.hoisted(() => ({
  getUserByEmailMock: vi.fn(),
  createUserMock: vi.fn(),
  generateVerificationTokenMock: vi.fn(),
  sendVerificationEmailMock: vi.fn(),
}));

vi.mock("~/server/db/calls/auth", () => ({
  getUserByEmail: getUserByEmailMock,
  createUser: createUserMock,
}));

vi.mock("~/lib/tokens", () => ({
  generateVerificationToken: generateVerificationTokenMock,
}));

vi.mock("~/lib/mail", () => ({
  sendVerificationEmail: sendVerificationEmailMock,
}));

import { register } from "./register";

const validValues = {
  email: "new-user@example.com",
  password: "Sup3r$ecret",
  name: "New User",
  organization: "ChemPuzz",
  role: Role.STUDENT,
};

beforeEach(() => {
  vi.clearAllMocks();
  getUserByEmailMock.mockResolvedValue(undefined);
  createUserMock.mockResolvedValue(undefined);
  generateVerificationTokenMock.mockResolvedValue({
    identifier: validValues.email,
    token: "verification-token",
  });
  sendVerificationEmailMock.mockResolvedValue(undefined);
});

describe("register", () => {
  it("always provisions the student role, even if a higher role is submitted", async () => {
    const result = await register({ ...validValues, role: Role.ADMIN });

    expect(result).toEqual({ success: "Confirmation email sent!" });
    const call = createUserMock.mock.calls[0]!;
    expect(call[0]).toBe(validValues.name);
    expect(call[1]).toBe(validValues.email);
    expect(call[2]).toMatch(/^\$2/);
    expect(call[3]).toBe(validValues.organization);
    expect(call[4]).toBe(Role.STUDENT);
  });

  it("still succeeds if verification email delivery fails", async () => {
    sendVerificationEmailMock.mockRejectedValue(new Error("resend offline"));

    const result = await register(validValues);

    expect(result).toEqual({ success: "Confirmation email sent!" });
    expect(createUserMock).toHaveBeenCalledTimes(1);
  });

  it("rejects an email that is already registered", async () => {
    getUserByEmailMock.mockResolvedValue({ id: "existing" });

    const result = await register(validValues);

    expect(result).toEqual({ error: "Email already in use!" });
    expect(createUserMock).not.toHaveBeenCalled();
  });

  it("rejects invalid fields", async () => {
    const result = await register({
      ...validValues,
      password: "weak",
    });

    expect(result).toEqual({ error: "Invalid fields!" });
    expect(createUserMock).not.toHaveBeenCalled();
  });
});
