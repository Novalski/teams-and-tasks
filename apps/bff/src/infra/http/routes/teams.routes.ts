import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { API_PREFIX } from "../api-prefix.js";
import { dataEnvelope, pageEnvelope, toData, toPage } from "../envelope.js";
import { presentTeam } from "../presenters/team.presenter.js";
import { idParamsSchema } from "../schemas/params.schemas.js";
import {
  createTeamBodySchema,
  listTeamsQuerySchema,
  teamResponseSchema,
  updateTeamBodySchema,
} from "../schemas/team.schemas.js";
import type { ApiRoutesOptions } from "./api.routes.js";

const teamEnvelope = dataEnvelope(teamResponseSchema);

export const teamsRoutes: FastifyPluginAsyncZod<ApiRoutesOptions> = async (app, { container }) => {
  const { teams } = container;

  app.get(
    "/teams",
    {
      schema: {
        querystring: listTeamsQuerySchema,
        response: { 200: pageEnvelope(teamResponseSchema) },
      },
    },
    async (request) => {
      const page = await teams.list.execute(request.query);
      return toPage(page, request.query, presentTeam);
    },
  );

  app.get(
    "/teams/:id",
    { schema: { params: idParamsSchema, response: { 200: teamEnvelope } } },
    async (request) => toData(presentTeam(await teams.get.execute(request.params.id))),
  );

  app.post(
    "/teams",
    { schema: { body: createTeamBodySchema, response: { 201: teamEnvelope } } },
    async (request, reply) => {
      const team = await teams.create.execute(request.body);
      return reply
        .code(201)
        .header("location", `${API_PREFIX}/teams/${team.id}`)
        .send(toData(presentTeam(team)));
    },
  );

  app.put(
    "/teams/:id",
    {
      schema: {
        params: idParamsSchema,
        body: updateTeamBodySchema,
        response: { 200: teamEnvelope },
      },
    },
    async (request) => {
      const team = await teams.update.execute({ teamId: request.params.id, ...request.body });
      return toData(presentTeam(team));
    },
  );

  app.delete("/teams/:id", { schema: { params: idParamsSchema } }, async (request, reply) => {
    await teams.delete.execute(request.params.id);
    return reply.code(204).send();
  });
};
