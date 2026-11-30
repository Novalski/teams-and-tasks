import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import { jsonSchemaTransform } from "fastify-type-provider-zod";
import { API_PREFIX } from "./api-prefix.js";

export const DOCS_PREFIX = `${API_PREFIX}/docs`;

/**
 * OpenAPI gerado a partir dos schemas Zod das rotas (sem documentação manual).
 * Interface em `/api/docs` e especificação em `/api/docs/json`.
 * Chamado direto na instância raiz (não via `app.register`, que isolaria o plugin
 * num contexto próprio e o Swagger não enxergaria as rotas) e antes das rotas.
 */
export function registerDocs(app: FastifyInstance): void {
  app.register(swagger, {
    openapi: {
      info: {
        title: "Teams and Tasks API",
        version: "1.0.0",
        description: [
          "API REST de times e tarefas.",
          "",
          "- Sucesso: `{ data }` ou `{ data, meta: { total, limit, offset } }` nas listagens.",
          "- Erro: `{ error: { code, message, details? } }`.",
          "- Toda resposta traz o cabeçalho `x-request-id` (o mesmo do log).",
        ].join("\n"),
      },
      tags: [
        { name: "teams", description: "Times (nome único, cor em `#RRGGBB`)" },
        { name: "tasks", description: "Tarefas, com os times embutidos" },
        { name: "summary", description: "Resumo da Home" },
        { name: "health", description: "Verificações para a plataforma" },
      ],
    },
    transform: jsonSchemaTransform,
  });

  app.register(swaggerUi, { routePrefix: DOCS_PREFIX });
}
