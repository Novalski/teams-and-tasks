import { z } from "zod";
import type { Page, Pagination } from "../../domain/repositories/pagination.js";
import { ERROR_CODES, type ErrorCode } from "./errors/error-codes.js";

/** `{ data }`: recurso único. */
export function dataEnvelope<T extends z.ZodType>(data: T) {
  return z.object({ data });
}

export const pageMetaSchema = z.object({
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});

/** `{ data: [...], meta: { total, limit, offset } }`: listagem paginada. */
export function pageEnvelope<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: pageMetaSchema });
}

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

const ERROR_RESPONSES = {
  400: "Requisição inválida (VALIDATION_ERROR, BAD_REQUEST)",
  404: "Recurso não encontrado (TEAM_NOT_FOUND, TASK_NOT_FOUND)",
  409: "Conflito (TEAM_NAME_TAKEN, TEAM_HAS_TASKS)",
} as const;

type ErrorStatus = keyof typeof ERROR_RESPONSES;

/** Respostas de erro de uma rota, para o Swagger e para validar o envelope enviado. */
export function errorResponses<S extends ErrorStatus>(...statuses: S[]) {
  return Object.fromEntries(
    statuses.map((status) => [status, errorEnvelopeSchema.describe(ERROR_RESPONSES[status])]),
  ) as Record<S, typeof errorEnvelopeSchema>;
}

/** 204: sem corpo. */
export const noContentSchema = z.null().describe("Sem conteúdo");

export function toData<T>(data: T): { data: T } {
  return { data };
}

export function toPage<T, R>(
  page: Page<T>,
  { limit, offset }: Pagination,
  present: (item: T) => R,
) {
  return { data: page.items.map(present), meta: { total: page.total, limit, offset } };
}

export function toError(code: ErrorCode, message: string, details?: unknown): ErrorEnvelope {
  return { error: details === undefined ? { code, message } : { code, message, details } };
}
