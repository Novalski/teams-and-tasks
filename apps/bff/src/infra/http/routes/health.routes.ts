import type { FastifyInstance } from "fastify";

export interface HealthRoutesOptions {
  checkDatabase: () => Promise<void>;
}

export async function healthRoutes(app: FastifyInstance, { checkDatabase }: HealthRoutesOptions) {
  const tags = ["health"];

  app.get(
    "/health",
    { schema: { tags, summary: "Liveness: o processo está no ar" } },
    async () => ({
      status: "ok",
      service: "bff",
    }),
  );

  const readiness = { tags, summary: "Readiness: o banco responde (503 se não)" };

  app.get("/health/ready", { schema: readiness }, async (_request, reply) => {
    try {
      await checkDatabase();
      return { status: "ok", checks: { database: "up" } };
    } catch (err) {
      app.log.warn({ err }, "Readiness check failed");
      return reply.code(503).send({ status: "unavailable", checks: { database: "down" } });
    }
  });
}
