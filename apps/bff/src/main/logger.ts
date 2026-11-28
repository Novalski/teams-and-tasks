import type { FastifyServerOptions } from "fastify";
import type { Env } from "./env.schema.js";

export function buildLoggerOptions(env: Env): FastifyServerOptions["logger"] {
  if (env.NODE_ENV === "test") return false;

  const base = {
    level: env.LOG_LEVEL,
    //Nunca registrar credenciais.
    redact: ["req.headers.authorization", "req.headers.cookie"],
  };

  if (env.NODE_ENV !== "development") return base;

  return {
    ...base,
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "HH:MM:ss",
        ignore: "pid,hostname",
      },
    },
  };
}
