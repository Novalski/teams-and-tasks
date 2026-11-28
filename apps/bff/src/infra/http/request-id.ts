import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";

export const REQUEST_ID_HEADER = "x-request-id";

/** Curto e sem espaços/quebras de linha: o valor vai direto para o log. */
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

/**
 * Reaproveita o id vindo do proxy/cliente quando é seguro; senão gera um UUID
 * (único entre instâncias e reinícios, ao contrário do contador padrão do Fastify).
 */
export function resolveRequestId(request: IncomingMessage): string {
  const incoming = request.headers[REQUEST_ID_HEADER];
  return typeof incoming === "string" && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
}
