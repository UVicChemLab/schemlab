import * as z from "zod";
import { appName, Role, Visibility } from "~/lib/types";

export const LoginSchema = z.object({
  email: z.email({
    message: "Email is required",
  }),
  password: z.string().min(6, {
    message: "Password is required",
  }),
  code: z.optional(z.string()),
});

export const RegisterSchema = z.object({
  email: z.email({
    message: "Email is required",
  }),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters" })
    .max(20, { message: "Password cannot exceed 20 characters" })
    .refine((val) => /[A-Z]/.test(val), {
      message: "Password must contain at least one uppercase letter.",
    })
    .refine((val) => /[a-z]/.test(val), {
      message: "Password must contain at least one lowercase letter.",
    })
    .refine((val) => /\d/.test(val), {
      message: "Password must contain at least one digit.",
    })
    .refine((val) => /[@$!%*?&]/.test(val), {
      message:
        "Password must contain at least one special character (@$!%*?&).",
    }),
  name: z.string().min(1, {
    message: "Name is required",
  }),
  organization: z.string().default(appName),
  role: z.enum(Role).default(Role.STUDENT),
});

export const ResetSchema = z.object({
  email: z.email({
    message: "Email is required",
  }),
});

export const NewPasswordSchema = z.object({
  password: z.string().min(6, {
    message: "Minimum 6 characters required!",
  }),
});

// Form inputs always submit strings; an empty field means "leave unchanged",
// not "set this field to the empty string" (which fails the min-length rules).
export const ProfileSchema = z
  .object({
    name: z.optional(z.string()),
    isTwoFactorEnabled: z.optional(z.boolean()),
    email: z
      .union([z.literal(""), z.email()])
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
    password: z
      .union([z.literal(""), z.string().min(6)])
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
    newPassword: z
      .union([z.literal(""), z.string().min(6)])
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
    organization: z
      .union([z.literal(""), z.string()])
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
  })
  .refine(
    (data) => {
      if (data.password && !data.newPassword) {
        return false;
      }

      return true;
    },
    {
      message: "New password is required!",
      path: ["newPassword"],
    },
  )
  .refine(
    (data) => {
      if (data.newPassword && !data.password) {
        return false;
      }

      return true;
    },
    {
      message: "Password is required!",
      path: ["password"],
    },
  );

export const OrganizationSchema = z.object({
  name: z.string().min(1, {
    message: "Name is required",
  }),
  uniqueName: z.string().min(1, {
    message: "Unique name is required",
  }),
  description: z.optional(z.string()),
  link: z.optional(z.string()),
  image: z.optional(z.string()),
});

export const SetSchema = z.object({
  id: z.number(),
  name: z.string().min(1, {
    message: "Name is required",
  }),
  desc: z.optional(z.string()),
  time: z.object({
    hours: z.number().default(0),
    minutes: z.number().default(0),
    seconds: z.number().default(0),
  }),
  visibility: z.enum(Visibility).default(Visibility.PUBLIC),
  // Optional: users without an organization can still create sets.
  organization: z.string().optional(),
});

export const QuestionTypeSchema = z.object({
  id: z.number(),
  name: z.string().min(1, {
    message: "Name is required",
  }),
  desc: z.optional(z.string()),
  visibility: z.enum(Visibility).default(Visibility.PUBLIC),
  // Optional: users without an organization can still create types.
  organization: z.string().optional(),
});

export const LevelSchema = z.object({
  id: z.number(),
  name: z.string().min(1, {
    message: "Name is required",
  }),
  desc: z.optional(z.string()),
  visibility: z.enum(Visibility).default(Visibility.PUBLIC),
  // Optional: users without an organization can still create levels.
  organization: z.string().optional(),
});

export const QuestionSchema = z.object({
  number: z.optional(z.string()),
  question: z.string().min(1, {
    message: "Question is required",
  }),
  answer: z.string().min(1, {
    message: "Answer is required",
  }),
  level: z.string().min(1, {
    message: "Level is required",
  }),
  type: z.string().min(1, {
    message: "Question Type is required",
  }),
  set: z.string().min(1, {
    message: "Question Set is required",
  }),
});

export const AnswerSchema = z.object({
  answer: z.string().min(1, {
    message: "Answer is required",
  }),
});
