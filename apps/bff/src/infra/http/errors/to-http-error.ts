import type { FastifyError } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";
import {
  TeamHasTasksError,
  TeamNameTakenError,
} from "../../../application/errors/conflict-error.js";
import {
  TaskNotFoundError,
  TeamNotFoundError,
} from "../../../application/errors/not-found-error.js";
import { type ErrorEnvelope, toError } from "../envelope.js";
import type { ErrorCode } from "./error-codes.js";

export interface HttpError {
  statusCode: number;
  body: ErrorEnvelope;
}

export interface ValidationIssue {
  location: string;
  path: string;
  message: string;
}

const INTERNAL_ERROR: HttpError = {
  statusCode: 500,
  body: toError("INTERNAL_ERROR", "An unexpected error occurred"),
};

/**
 * Traduz qualquer erro em status + envelope.
 * É o único ponto que conhece HTTP: os use cases lançam erros de aplicação.
 */
export function toHttpError(error: unknown): HttpError {
  if (hasZodFastifySchemaValidationErrors(error)) {
    const location = error.validationContext ?? "request";
    const details: ValidationIssue[] = error.validation.map((issue) => ({
      location,
      path: issue.instancePath.split("/").filter(Boolean).join("."),
      message: issue.message ?? "Invalid value",
    }));
    return { statusCode: 400, body: toError("VALIDATION_ERROR", `Invalid ${location}`, details) };
  }

  if (error instanceof TeamNotFoundError) {
    return {
      statusCode: 404,
      body: toError("TEAM_NOT_FOUND", error.message, { teamIds: error.teamIds }),
    };
  }

  if (error instanceof TaskNotFoundError) {
    return {
      statusCode: 404,
      body: toError("TASK_NOT_FOUND", error.message, { taskId: error.taskId }),
    };
  }

  if (error instanceof TeamHasTasksError) {
    return {
      statusCode: 409,
      body: toError("TEAM_HAS_TASKS", error.message, { teamId: error.teamId }),
    };
  }

  if (error instanceof TeamNameTakenError) {
    return {
      statusCode: 409,
      body: toError("TEAM_NAME_TAKEN", error.message, { name: error.teamName }),
    };
  }

  // Erros 4xx do próprio Fastify (JSON malformado, corpo grande demais, content-type...).
  if (isClientError(error)) {
    const CODE_MAP: Record<
      number,
      Extract<ErrorCode, "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE">
    > = {
      413: "PAYLOAD_TOO_LARGE",
      415: "UNSUPPORTED_MEDIA_TYPE",
    };

    const code = CODE_MAP[error.statusCode] ?? "BAD_REQUEST";

    return { statusCode: error.statusCode, body: toError(code, error.message) };
  }

  return INTERNAL_ERROR;
}

function isClientError(error: unknown): error is FastifyError & { statusCode: number } {
  const statusCode = (error as Partial<FastifyError> | null)?.statusCode;
  return typeof statusCode === "number" && statusCode >= 400 && statusCode < 500;
}
