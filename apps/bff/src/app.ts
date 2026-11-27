import Fastify, { type FastifyServerOptions } from "fastify";

export function createApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options);

  app.get("/health", () => {
    return { status: "ok", service: "bff" };
  });

  return app;
}
