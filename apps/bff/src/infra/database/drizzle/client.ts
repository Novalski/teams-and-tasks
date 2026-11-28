import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

export interface DatabaseOptions {
  url: string;
  maxConnections?: number;
  /** false só para provedores com certificado próprio. Padrão: validar. */
  sslRejectUnauthorized?: boolean;
}

export function createDatabase({
  url,
  maxConnections = 10,
  sslRejectUnauthorized = true,
}: DatabaseOptions) {
  const pool = new Pool({
    connectionString: url,
    max: maxConnections,
    connectionTimeoutMillis: 5_000,
    ...(sslRejectUnauthorized ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  const db = drizzle(pool, { schema });

  return {
    db,
    /** O Pool só conecta na primeira query; use para confirmar que o banco está acessível. */
    ping: async (): Promise<void> => {
      await pool.query("SELECT 1");
    },
    close: () => pool.end(),
  };
}

export type Database = ReturnType<typeof createDatabase>["db"];
