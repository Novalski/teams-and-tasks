import { z } from "zod";
import { paginationQuerySchema, searchQuerySchema } from "./list-query.schemas.js";

/** Limites alinhados às colunas do banco (teams.name varchar(80), teams.description varchar(500)). */
const name = z.string().trim().min(1).max(80).describe("Único, sem diferenciar maiúsculas");
const colorHex = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, { error: "colorHex must be a hex value like #3366FF" })
  .describe("Cor no formato #RRGGBB (salva em maiúsculas)");
const description = z.string().trim().max(500).nullish();

export const listTeamsQuerySchema = paginationQuerySchema.extend({
  search: searchQuerySchema.describe("Busca em name e description"),
});

const teamBodySchema = z.object({
  name,
  colorHex,
  description,
});

export const createTeamBodySchema = teamBodySchema;

/** PUT: mesmo formato do POST; `description` omitida é limpa. */
export const updateTeamBodySchema = teamBodySchema;

export const teamResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  colorHex: z.string(),
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TeamResponse = z.infer<typeof teamResponseSchema>;
export type ListTeamsQuery = z.infer<typeof listTeamsQuerySchema>;
export type CreateTeamBody = z.infer<typeof createTeamBodySchema>;
export type UpdateTeamBody = z.infer<typeof updateTeamBodySchema>;
