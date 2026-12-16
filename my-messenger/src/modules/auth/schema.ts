import z from "zod";

export const signupSchema = z
  .object({
    email: z.email(),
    password: z.string().min(5),
    confirmPassword: z.string().min(5),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword "],
    error: "passwords don't match",
  });
