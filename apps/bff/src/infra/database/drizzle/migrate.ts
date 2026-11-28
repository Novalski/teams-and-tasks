import { migrate } from "drizzle-orm/node-postgres/migrator";
import { env } from "../../../main/env.js";
import { createDatabase } from "./client.js";

const database = createDatabase({
  url: env.DATABASE_URL,
  maxConnections: 1,
  sslRejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
});

try {
  await migrate(database.db, { migrationsFolder: "./drizzle" });
  console.log("✅ Database migration completed successfully.");
} catch (error) {
  console.error("❌ Database migration failed:", error);
  // Código de saída ≠ 0 faz o pipeline de deploy parar em vez de seguir com o banco desatualizado.
  process.exitCode = 1;
} finally {
  await database.close();
}
