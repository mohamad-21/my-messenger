import z from "zod";

export const changeNameSchema = z.object({
  firstname: z.string().max(30),
  lastname: z.string().max(30).optional(),
});

export const chooseUsernameSchema = z.object({
  username: z
    .string()
    .refine(
      value => /^[A-Za-z][A-Za-z0-9_]{5,30}$/.test(value),
      "Username can only contain a-z, 0-9, underscores and length between 5-30",
    ),
});
