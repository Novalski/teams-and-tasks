import type { ErrorEnvelope } from "@teams-and-tasks/contracts";
import { env } from "@/shared/config/env";
import { ApiError } from "./api-error";

export const API_BASE_PATH = "/api";
export const REQUEST_ID_HEADER = "x-request-id";
const DEFAULT_TIMEOUT_MS = 15_000;

type QueryValue = string | number | boolean | null | undefined;
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RequestOptions {
  /** Valores `undefined`, `null` e `""` são omitidos. */
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Cancelamento vindo de fora (ex.: TanStack Query ao trocar de filtro). */
  signal?: AbortSignal;
  timeoutMs?: number;
}

export function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");
  return `${env.apiUrl}${API_BASE_PATH}${path}${params ? `?${params}` : ""}`;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined; // ex.: página HTML de um proxy (502)
  }
}

function isErrorEnvelope(payload: unknown): payload is ErrorEnvelope {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) return false;
  const error = (payload as { error: unknown }).error;
  return typeof error === "object" && error !== null && "code" in error && "message" in error;
}

async function request<T>(method: HttpMethod, path: string, options: RequestOptions = {}) {
  const { query, body, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  // Junta o cancelamento externo com o timeout (sem depender de AbortSignal.any).
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abortFromCaller);

  const hasBody = body !== undefined;
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: hasBody
        ? { Accept: "application/json", "Content-Type": "application/json" }
        : { Accept: "application/json" },
      body: hasBody ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    // Cancelamento pedido por quem chamou: repassa como está (o Query o ignora).
    if (signal?.aborted) throw error;
    if (timedOut) {
      throw new ApiError({
        status: 0,
        code: "TIMEOUT",
        message: "Request timed out",
        cause: error,
      });
    }
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Network error",
      cause: error,
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }

  const requestId = response.headers.get(REQUEST_ID_HEADER) ?? undefined;
  if (response.status === 204) return undefined as T;

  const payload = await readJson(response);
  if (response.ok) return payload as T;

  if (isErrorEnvelope(payload)) {
    const { code, message, details } = payload.error;
    throw new ApiError({ status: response.status, code, message, details, requestId });
  }
  throw new ApiError({
    status: response.status,
    code: "UNKNOWN",
    message: `HTTP ${response.status}`,
    requestId,
  });
}

type WithoutBody = Omit<RequestOptions, "body">;
type WithBody = Omit<RequestOptions, "body" | "query">;

/** Devolve o envelope da API (`{ data }`, `{ data, meta }`) ou `undefined` no 204. */
export const http = {
  get: <T>(path: string, options?: WithoutBody) => request<T>("GET", path, options),
  post: <T>(path: string, body: unknown, options?: WithBody) =>
    request<T>("POST", path, { ...options, body }),
  put: <T>(path: string, body: unknown, options?: WithBody) =>
    request<T>("PUT", path, { ...options, body }),
  patch: <T>(path: string, body: unknown, options?: WithBody) =>
    request<T>("PATCH", path, { ...options, body }),
  delete: (path: string, options?: WithoutBody) => request<void>("DELETE", path, options),
};
