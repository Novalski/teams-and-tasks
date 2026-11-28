import cors from "@fastify/cors";
import Fastify, { type FastifyServerOptions } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { API_PREFIX } from "./infra/http/api-prefix.js";
import { registerDocs } from "./infra/http/docs.js";
import { registerErrorHandling } from "./infra/http/errors/error-handler.js";
import { REQUEST_ID_HEADER, resolveRequestId } from "./infra/http/request-id.js";
import { apiRoutes } from "./infra/http/routes/api.routes.js";
import { healthRoutes } from "./infra/http/routes/health.routes.js";
import { type Container, createContainer } from "./main/container.js";

export { API_PREFIX } from "./infra/http/api-prefix.js";

export interface AppDependencies {
  /** Padrão: container com repositórios InMemory (útil em testes). */
  container?: Container;
  checkDatabase?: () => Promise<void>;
  /** Política do `@fastify/cors`; padrão desligado. Ver `resolveCorsOrigin`. */
  corsOrigin?: boolean | string[];
  onClose?: () => Promise<void> | void;
  /** Swagger em `/api/docs`; padrão desligado (o server.ts usa `DOCS_ENABLED`). */
  docs?: boolean;
}

export function createApp(options: FastifyServerOptions = {}, deps: AppDependencies = {}) {
  const app = Fastify({
    // O id é resolvido (e validado) por `resolveRequestId`, não lido direto do cabeçalho.
    requestIdHeader: false,
    genReqId: resolveRequestId,
    ...options,
  }).withTypeProvider<ZodTypeProvider>();

  // Devolve o id em toda resposta (inclusive erros e 404), para cruzar com o log.
  app.addHook("onRequest", async (request, reply) => {
    reply.header(REQUEST_ID_HEADER, request.id);
  });

  // Se fornecido, fecha recursos externos (ex.: banco) quando o servidor fecha.
  deps.onClose && app.addHook("onClose", deps.onClose);

  // Os schemas Zod das rotas validam a entrada e filtram a saída.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerErrorHandling(app);

  app.register(cors, {
    origin: deps.corsOrigin ?? false,
    // O padrão do plugin é só GET, HEAD e POST.
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
    // Sem isso, o JavaScript do navegador (Expo Web) não consegue ler o cabeçalho.
    exposedHeaders: [REQUEST_ID_HEADER],
  });

  // Antes das rotas: o Swagger só documenta as rotas registradas depois dele.
  if (deps.docs) registerDocs(app);

  app.register(healthRoutes, {
    checkDatabase: deps.checkDatabase ?? (async () => {}),
  });

  app.register(apiRoutes, {
    prefix: API_PREFIX,
    container: deps.container ?? createContainer(),
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
