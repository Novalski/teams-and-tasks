import { z } from "zod";
import { ERROR_CODES } from "./error-codes.js";

export const pageMetaSchema = z.object({
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type PageMeta = z.infer<typeof pageMetaSchema>;
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;
export type DataEnvelope<T> = { data: T };
export type PageEnvelope<T> = { data: T[]; meta: PageMeta };

/** Item de `details` em VALIDATION_ERROR. */
export interface ValidationIssue {
  /** Parte da requisição: `body`, `querystring`, `params`, `headers` (ou `request`). */
  location: string;
  /** Caminho do campo com pontos, ex.: `teamIds.0`. */
  path: string;
  message: string;
}
