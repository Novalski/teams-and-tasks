import { sql } from "drizzle-orm";
import type { Database } from "../src/infra/database/drizzle/client.js";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgres://teams_tasks:teams_tasks@localhost:5433/teams_tasks_test";

export async function truncateAll(db: Database): Promise<void> {
  await db.execute(sql`TRUNCATE task_teams, tasks, teams`);
}
