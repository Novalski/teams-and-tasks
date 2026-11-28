import { createApp } from "./app.js";
import { createDatabase } from "./infra/database/drizzle/client.js";
import { DrizzleTasksRepository } from "./infra/database/drizzle/repositories/drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "./infra/database/drizzle/repositories/drizzle-teams-repository.js";
import { createContainer } from "./main/container.js";
import { resolveCorsOrigin } from "./main/cors.js";
import { env } from "./main/env.js";
import { registerGracefulShutdown } from "./main/graceful-shutdown.js";
import { buildLoggerOptions } from "./main/logger.js";

const database = createDatabase({
  url: env.DATABASE_URL,
  maxConnections: env.DATABASE_POOL_MAX,
  sslRejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
});

const container = createContainer({
  teamsRepository: new DrizzleTeamsRepository(database.db),
  tasksRepository: new DrizzleTasksRepository(database.db),
});

const app = createApp(
  {
    logger: buildLoggerOptions(env),
    trustProxy: env.TRUST_PROXY,
  },
  {
    container,
    checkDatabase: database.ping,
    corsOrigin: resolveCorsOrigin(env),
    docs: env.DOCS_ENABLED,
    onClose: () => database.close(),
  },
);

// Registrado antes do start para cobrir também um SIGTERM durante a inicialização.
registerGracefulShutdown(app);

async function startServer() {
  try {
    // Falha rápido: não sobe o servidor se o banco estiver inacessível.
    await database.ping();
    app.log.info("Database connected");

    // O logger do Fastify já registra "Server listening at ...".
    await app.listen({ port: env.PORT, host: env.HOST });
  } catch (err) {
    app.log.error(err);
    await database.close();
    process.exit(1);
  }
}

await startServer();
