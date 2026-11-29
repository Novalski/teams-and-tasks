import { teamBodySchema, teamResponseSchema } from "@teams-and-tasks/contracts";
import type { z } from "zod";
import { paginationQuerySchema, searchQuerySchema } from "./list-query.schemas.js";

export const listTeamsQuerySchema = paginationQuerySchema.extend({
  search: searchQuerySchema.describe("Busca em name e description"),
});

export const createTeamBodySchema = teamBodySchema;

/** PUT: mesmo formato do POST; `description` omitida é limpa. */
export const updateTeamBodySchema = teamBodySchema;

export { teamResponseSchema };

export type TeamResponse = z.infer<typeof teamResponseSchema>;
export type ListTeamsQuery = z.infer<typeof listTeamsQuerySchema>;
export type CreateTeamBody = z.infer<typeof createTeamBodySchema>;
export type UpdateTeamBody = z.infer<typeof updateTeamBodySchema>;
