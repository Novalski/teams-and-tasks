import { SEARCH_MAX } from "@teams-and-tasks/contracts";
import { z } from "zod";
import { DEFAULT_LIMIT, MAX_LIMIT } from "../../../domain/repositories/pagination.js";

/** Query strings chegam como texto: os números são convertidos (`z.coerce`). */
export const paginationQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_LIMIT)
    .default(DEFAULT_LIMIT)
    .describe(`Itens por página (1 a ${MAX_LIMIT}). Padrão: ${DEFAULT_LIMIT}`),
  offset: z.coerce.number().int().min(0).default(0).describe("Itens a pular. Padrão: 0"),
});

/** Remove espaços das pontas; busca vazia é ignorada. */
export const searchQuerySchema = z
  .string()
  .trim()
  .max(SEARCH_MAX)
  .optional()
  .transform((value) => value || undefined)
  .describe("Busca parcial, sem diferenciar maiúsculas");
