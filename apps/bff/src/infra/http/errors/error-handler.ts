import type { FastifyInstance } from "fastify";
import { toError } from "../envelope.js";
import { toHttpError } from "./to-http-error.js";

/** Registra o tratamento global de erros e de rotas inexistentes (envelope `{ error }`). */
export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const { statusCode, body } = toHttpError(error);

    if (statusCode >= 500) {
      // Detalhes só no log (com o id da requisição); o cliente recebe mensagem genérica.
      request.log.error({ err: error }, "Unhandled error");
    }

    return reply.code(statusCode).send(body);
  });

  app.setNotFoundHandler((request, reply) =>
    reply
      .code(404)
      .send(toError("ROUTE_NOT_FOUND", `Route ${request.method} ${request.url} not found`)),
  );
}
