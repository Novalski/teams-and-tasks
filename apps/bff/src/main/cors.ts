import type { Env } from "./env.schema.js";

/**
 * Política de CORS para o `@fastify/cors`:
 * - origens configuradas em `CORS_ORIGINS` → somente elas;
 * - sem configuração em development → qualquer origem (facilita o Expo Web);
 * - sem configuração nos demais ambientes → CORS desligado.
 *
 * Apps nativos (iOS/Android) não enviam `Origin`, então não dependem disso.
 */
export function resolveCorsOrigin(env: Pick<Env, "NODE_ENV" | "CORS_ORIGINS">): boolean | string[] {
  if (env.CORS_ORIGINS.length > 0) return env.CORS_ORIGINS;
  return env.NODE_ENV === "development";
}
