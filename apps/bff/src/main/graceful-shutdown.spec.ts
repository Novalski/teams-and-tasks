import { afterEach, describe, expect, it, vi } from "vitest";
import { registerGracefulShutdown } from "./graceful-shutdown.js";

function fakeApp(close: () => Promise<unknown> = async () => {}) {
  return { close: vi.fn(close), log: { info: vi.fn(), error: vi.fn() } };
}

describe("registerGracefulShutdown", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("should close the app and exit with code 0", async () => {
    const app = fakeApp();
    const exit = vi.fn();
    const { shutdown } = registerGracefulShutdown(app, { signals: [], exit });

    await shutdown("SIGTERM");

    expect(app.close).toHaveBeenCalledOnce();
    expect(app.log.info).toHaveBeenCalledWith({ signal: "SIGTERM" }, "Shutting down");
    expect(exit).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("should ignore repeated signals while shutting down", async () => {
    const app = fakeApp();
    const exit = vi.fn();
    const { shutdown } = registerGracefulShutdown(app, { signals: [], exit });

    await Promise.all([shutdown("SIGTERM"), shutdown("SIGINT")]);

    expect(app.close).toHaveBeenCalledOnce();
    expect(exit).toHaveBeenCalledOnce();
  });

  it("should exit with code 1 when closing fails", async () => {
    const error = new Error("close failed");
    const app = fakeApp(async () => {
      throw error;
    });
    const exit = vi.fn();
    const { shutdown } = registerGracefulShutdown(app, { signals: [], exit });

    await shutdown("SIGTERM");

    expect(app.log.error).toHaveBeenCalledWith(error, "Error during shutdown");
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("should force exit with code 1 when closing takes too long", async () => {
    vi.useFakeTimers();
    const app = fakeApp(() => new Promise(() => {}));
    const exit = vi.fn();
    const { shutdown } = registerGracefulShutdown(app, { signals: [], exit, timeoutMs: 5_000 });

    void shutdown("SIGTERM");
    await vi.advanceTimersByTimeAsync(4_999);
    expect(exit).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(app.log.error).toHaveBeenCalledWith("Shutdown timed out, forcing exit");
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("should register a one-time listener for each signal", () => {
    const before = process.listenerCount("SIGUSR2");
    registerGracefulShutdown(fakeApp(), { signals: ["SIGUSR2"], exit: vi.fn() });

    expect(process.listenerCount("SIGUSR2")).toBe(before + 1);
    process.removeAllListeners("SIGUSR2");
  });
});
