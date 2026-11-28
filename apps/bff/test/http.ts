import type { App } from "../src/app.js";

/** Atalhos para os testes de rota com `app.inject()`. */
export function httpClient(app: App) {
  const call = (
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    url: string,
    payload?: object,
  ) => app.inject({ method, url, ...(payload ? { payload } : {}) });

  return {
    get: (url: string) => call("GET", url),
    post: (url: string, payload: object) => call("POST", url, payload),
    put: (url: string, payload: object) => call("PUT", url, payload),
    patch: (url: string, payload: object) => call("PATCH", url, payload),
    delete: (url: string) => call("DELETE", url),
  };
}

export type HttpClient = ReturnType<typeof httpClient>;
