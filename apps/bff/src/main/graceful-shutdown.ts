/** O mínimo que o shutdown precisa do app (o FastifyInstance atende). */
export interface ShutdownTarget {
  close(): Promise<unknown>;
  log: {
    info(obj: object, msg?: string): void;
    error(objOrMsg: unknown, msg?: string): void;
  };
}

export interface GracefulShutdownOptions {
  /** Tempo máximo para fechar conexões antes de forçar a saída. */
  timeoutMs?: number;
  signals?: readonly NodeJS.Signals[];
  /** Injetável para testes; o padrão encerra o processo. */
  exit?: (code: number) => void;
}

/**
 * Ao receber SIGTERM/SIGINT, fecha o app (o que dispara os hooks onClose, como o
 * fechamento do pool do banco) e encerra o processo. Registre antes de iniciar o servidor.
 */
export function registerGracefulShutdown(
  app: ShutdownTarget,
  {
    timeoutMs = 10_000,
    signals = ["SIGTERM", "SIGINT"],
    exit = (code) => process.exit(code),
  }: GracefulShutdownOptions = {},
) {
  let shuttingDown = false;

  async function shutdown(signal: NodeJS.Signals): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    app.log.info({ signal }, "Shutting down");

    // Garante a saída mesmo se alguma conexão travar o fechamento.
    const forceExit = setTimeout(() => {
      app.log.error("Shutdown timed out, forcing exit");
      exit(1);
    }, timeoutMs);
    forceExit.unref();

    try {
      await app.close();
      clearTimeout(forceExit);
      exit(0);
    } catch (err) {
      clearTimeout(forceExit);
      app.log.error(err, "Error during shutdown");
      exit(1);
    }
  }

  for (const signal of signals) {
    process.once(signal, () => void shutdown(signal));
  }

  return { shutdown };
}
