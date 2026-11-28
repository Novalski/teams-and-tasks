import { createApp } from "./app.js";
import { createDatabase } from "./infra/database/drizzle/client.js";
// import { DrizzleTasksRepository } from "./infra/database/drizzle/repositories/drizzle-tasks-repository.js";
// import { DrizzleTeamsRepository } from "./infra/database/drizzle/repositories/drizzle-teams-repository.js";
// import { createContainer } from "./main/container.js";
import { env } from "./main/env.js";
import { registerGracefulShutdown } from "./main/graceful-shutdown.js";
import { buildLoggerOptions } from "./main/logger.js";

const database = createDatabase({
  url: env.DATABASE_URL,
  maxConnections: env.DATABASE_POOL_MAX,
  sslRejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
});

//container é o objeto que contém todas as dependências da aplicação, como repositórios, serviços, etc. Ele é criado a partir do banco de dados e dos repositórios.
//ainda não é usado, mas será usado para injetar as dependências nos serviços e controladores da aplicação.
// const container = createContainer({
//   teamsRepository: new DrizzleTeamsRepository(database.db),
//   tasksRepository: new DrizzleTasksRepository(database.db),
// });

const app = createApp(
  {
    logger: buildLoggerOptions(env),
    trustProxy: env.TRUST_PROXY,
    requestIdHeader: "x-request-id", // propaga o id de rastreio vindo do proxy
  },
  { checkDatabase: database.ping },
);
app.addHook("onClose", () => database.close());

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
