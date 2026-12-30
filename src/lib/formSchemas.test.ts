import { describe, expect, it } from "vitest";
import {
  AnswerSchema,
  LoginSchema,
  RegisterSchema,
  SetSchema,
} from "./formSchemas";
import { appName, Role, Visibility } from "./types";

describe("LoginSchema", () => {
  it("accepts a valid email and password", () => {
    const result = LoginSchema.safeParse({
      email: "student@example.com",
      password: "secret1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = LoginSchema.safeParse({
      email: "not-an-email",
      password: "secret1",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing password", () => {
    const result = LoginSchema.safeParse({ email: "a@b.com" });
    expect(result.success).toBe(false);
  });
});

describe("RegisterSchema", () => {
  const validPassword = "Sup3r$ecret";

  it("accepts a password meeting all complexity rules", () => {
    const result = RegisterSchema.safeParse({
      email: "a@b.com",
      password: validPassword,
      name: "Test User",
    });
    expect(result.success).toBe(true);
  });

  it.each([
    ["sh0rt!a", "too short"],
    ["nouppercase1!", "missing uppercase"],
    ["NOLOWERCASE1!", "missing lowercase"],
    ["NoDigitsHere!", "missing digit"],
    ["NoSpecial123", "missing special character"],
  ])("rejects a password that is %s (%s)", (password) => {
    const result = RegisterSchema.safeParse({
      email: "a@b.com",
      password,
      name: "Test User",
    });
    expect(result.success).toBe(false);
  });

  it("defaults organization to the app name and role to student", () => {
    const result = RegisterSchema.parse({
      email: "a@b.com",
      password: validPassword,
      name: "Test User",
    });
    expect(result.organization).toBe(appName);
    expect(result.role).toBe(Role.STUDENT);
  });
});

describe("SetSchema", () => {
  it("defaults visibility to public", () => {
    const result = SetSchema.parse({
      id: 1,
      name: "Test Set",
      organization: "1",
      time: { hours: 0, minutes: 0, seconds: 0 },
    });
    expect(result.visibility).toBe(Visibility.PUBLIC);
  });

  it("requires an organization", () => {
    const result = SetSchema.safeParse({
      id: 1,
      name: "Test Set",
      time: { hours: 0, minutes: 0, seconds: 0 },
    });
    expect(result.success).toBe(false);
  });
});

describe("AnswerSchema", () => {
  it("rejects an empty answer", () => {
    const result = AnswerSchema.safeParse({ answer: "" });
    expect(result.success).toBe(false);
  });

  it("accepts a non-empty answer", () => {
    const result = AnswerSchema.safeParse({ answer: "CCO" });
    expect(result.success).toBe(true);
  });
});
