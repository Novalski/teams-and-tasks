import Fastify, { type FastifyServerOptions } from "fastify";
import { healthRoutes } from "./infra/http/routes/health.routes.js";

export interface AppDependencies {
  checkDatabase?: () => Promise<void>;
}

export function createApp(options: FastifyServerOptions = {}, deps: AppDependencies = {}) {
  const app = Fastify(options);

  app.register(healthRoutes, {
    checkDatabase: deps.checkDatabase ?? (async () => {}),
  });

  return app;
}
