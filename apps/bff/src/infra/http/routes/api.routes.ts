import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Container } from "../../../main/container.js";
import { summaryRoutes } from "./summary.routes.js";
import { tasksRoutes } from "./tasks.routes.js";
import { teamsRoutes } from "./teams.routes.js";

export interface ApiRoutesOptions {
  container: Container;
}

/** Rotas de negócio, registradas sob o prefixo da API (ver `API_PREFIX`). */
export const apiRoutes: FastifyPluginAsyncZod<ApiRoutesOptions> = async (app, { container }) => {
  // Só o container: repassar as opções inteiras levaria junto o `prefix` (→ /api/api/...).
  await app.register(teamsRoutes, { container });
  await app.register(tasksRoutes, { container });
  await app.register(summaryRoutes, { container });
};
