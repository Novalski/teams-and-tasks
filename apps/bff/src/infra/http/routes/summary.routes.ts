import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { dataEnvelope, errorResponses, toData } from "../envelope.js";
import { summaryQuerySchema, summaryResponseSchema } from "../schemas/summary.schemas.js";
import type { ApiRoutesOptions } from "./api.routes.js";

export const summaryRoutes: FastifyPluginAsyncZod<ApiRoutesOptions> = async (
  app,
  { container },
) => {
  app.get(
    "/summary",
    {
      schema: {
        tags: ["summary"],
        summary: "Números da Home: times, tarefas, em andamento, canceladas e atrasadas",
        description:
          "Atrasadas: pendentes ou em andamento com prazo antes de `today` (a data do aparelho, " +
          "não a do servidor). Prazo igual a `today` ainda não está atrasado.",
        querystring: summaryQuerySchema,
        response: { 200: dataEnvelope(summaryResponseSchema), ...errorResponses(400) },
      },
    },
    async (request) => toData(await container.summary.get.execute(request.query.today)),
  );
};
