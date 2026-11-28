import { sql } from "drizzle-orm";
import { DrizzleTasksRepository } from "../../../infra/database/drizzle/repositories/drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "../../../infra/database/drizzle/repositories/drizzle-teams-repository.js";
import { createContainer } from "../../../main/container.js";
import { env } from "../../../main/env.js";
import { createDatabase } from "./client.js";

if (env.NODE_ENV === "production") {
  console.log("Seeding not allowed in production mode...");
  process.exit(1);
}

const database = createDatabase({ url: env.DATABASE_URL, maxConnections: 1 });
const { teams, tasks } = createContainer({
  teamsRepository: new DrizzleTeamsRepository(database.db),
  tasksRepository: new DrizzleTasksRepository(database.db),
});

try {
  await database.db.execute(sql`TRUNCATE task_teams, tasks, teams`);

  const frontend = await teams.create.execute({ name: "Frontend", colorHex: "#FF5733" });
  const backend = await teams.create.execute({ name: "Backend", colorHex: "#33FF57" });
  const devops = await teams.create.execute({ name: "DevOps", colorHex: "#3357FF" });

  await tasks.create.execute({
    title: "Integrar app com BFF",
    description: "Consumir os endpoints de times e tarefas",
    teamIds: [frontend.id, backend.id],
  });

  await tasks.create.execute({
    title: "Configurar CI",
    description: "Lint, typecheck e testes no pipeline",
    teamIds: [devops.id],
    status: "in-progress",
  });

  console.log("✅ Database seeding completed successfully.");
} catch (error) {
  console.error("❌ Database seeding failed:", error);
  process.exitCode = 1;
} finally {
  await database.close();
}
