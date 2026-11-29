import type { ErrorCode, ValidationIssue } from "@teams-and-tasks/contracts";

/** Códigos da API mais os gerados no cliente quando não há resposta utilizável. */
export type ApiErrorCode = ErrorCode | "NETWORK_ERROR" | "TIMEOUT" | "UNKNOWN";

interface ApiErrorInit {
  /** 0 quando não houve resposta (rede ou timeout). */
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: unknown;
  requestId?: string;
  cause?: unknown;
}

export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;
  /** Valor do cabeçalho x-request-id, para cruzar com o log do BFF. */
  readonly requestId?: string;

  constructor({ status, code, message, details, requestId, cause }: ApiErrorInit) {
    super(message, { cause });
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isValidationIssue(value: unknown): value is ValidationIssue {
  if (typeof value !== "object" || value === null) return false;
  const issue = value as Record<string, unknown>;
  return typeof issue.path === "string" && typeof issue.message === "string";
}

/** Erros por campo de um VALIDATION_ERROR (vazio para qualquer outro erro). */
export function validationIssues(error: unknown): ValidationIssue[] {
  if (!isApiError(error) || error.code !== "VALIDATION_ERROR" || !Array.isArray(error.details)) {
    return [];
  }
  return error.details.filter(isValidationIssue);
}
