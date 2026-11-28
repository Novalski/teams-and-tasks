import { z } from "zod";

/** Lista separada por vírgula (ex.: "https://a.com, http://localhost:8081"). */
const urlList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.url({ protocol: /^https?$/, error: "each origin must be an http(s) URL" })));

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().default(3333),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  TRUST_PROXY: z.stringbool().default(false),
  DATABASE_SSL_REJECT_UNAUTHORIZED: z.stringbool().default(true),
  /** Origens permitidas no CORS. Vazio: qualquer origem em development, CORS desligado fora dele. */
  CORS_ORIGINS: urlList,
  /** Swagger em `/api/docs`. Ligado por padrão para facilitar a avaliação em homologação. */
  DOCS_ENABLED: z.stringbool().default(true),
  /** Libera o seed (que apaga os dados) quando NODE_ENV=production. */
  ALLOW_SEED: z.stringbool().default(false),
});

export type Env = z.infer<typeof envSchema>;
