import { z } from "zod";

const name = z.string().trim().min(1).max(50);
const color = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, { error: "Color must be a hex value like #3366FF" });

export const teamParamsSchema = z.object({
  teamId: z.uuid(),
});

export const createTeamBodySchema = z.object({
  name,
  color,
});

export const updateTeamBodySchema = z
  .object({
    name: name.optional(),
    color: color.optional(),
  })
  .refine((body) => body.name !== undefined || body.color !== undefined, {
    error: "Provide at least one field to update",
  });

export type TeamParams = z.infer<typeof teamParamsSchema>;
export type CreateTeamBody = z.infer<typeof createTeamBodySchema>;
export type UpdateTeamBody = z.infer<typeof updateTeamBodySchema>;
