import type { FastifyInstance } from "fastify";

export interface HealthRoutesOptions {
  checkDatabase: () => Promise<void>;
}

export async function healthRoutes(app: FastifyInstance, { checkDatabase }: HealthRoutesOptions) {
  app.get("/health", async () => ({ status: "ok", service: "bff" }));

  app.get("/health/ready", async (_request, reply) => {
    try {
      await checkDatabase();
      return { status: "ok", checks: { database: "up" } };
    } catch (err) {
      app.log.warn({ err }, "Readiness check failed");
      return reply.code(503).send({ status: "unavailable", checks: { database: "down" } });
    }
  });
}
