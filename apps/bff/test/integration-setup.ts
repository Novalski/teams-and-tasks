import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/infra/database/drizzle/client.js";
import { TEST_DATABASE_URL } from "./database.js";

export default async function setup() {
  const database = createDatabase({ url: TEST_DATABASE_URL, maxConnections: 1 });
  try {
    await migrate(database.db, { migrationsFolder: "./drizzle" });
  } finally {
    await database.close();
  }
}
