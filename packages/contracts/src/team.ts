import { z } from "zod";
import { COLOR_HEX_REGEX, TEAM_LIMITS } from "./constants.js";

export const teamBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(TEAM_LIMITS.NAME_MIN)
    .max(TEAM_LIMITS.NAME_MAX)
    .describe("Único, sem diferenciar maiúsculas"),
  colorHex: z
    .string()
    .regex(COLOR_HEX_REGEX, { error: "colorHex must be a hex value like #3366FF" })
    .describe("Cor no formato #RRGGBB (salva em maiúsculas)"),
  description: z.string().trim().max(TEAM_LIMITS.DESCRIPTION_MAX).nullish(),
});

export const teamResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  colorHex: z.string(),
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** O que o cliente envia (antes de trim e defaults). */
export type TeamBodyInput = z.input<typeof teamBodySchema>;
/** O que o servidor recebe após a validação. */
export type TeamBody = z.output<typeof teamBodySchema>;
export type TeamDto = z.infer<typeof teamResponseSchema>;
