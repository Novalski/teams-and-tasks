import { createApp } from "./app.js";

const app = createApp({ logger: true });
const port = Number(process.env.PORT ?? 3333);

async function startServer() {
  try {
    await app.listen({ port, host: "0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

await startServer();
