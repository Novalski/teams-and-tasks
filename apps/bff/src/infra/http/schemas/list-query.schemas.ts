import { z } from "zod";
import { DEFAULT_LIMIT, MAX_LIMIT } from "../../../domain/repositories/pagination.js";

/** Query strings chegam como texto: os números são convertidos (`z.coerce`). */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  offset: z.coerce.number().int().min(0).default(0),
});

/** Remove espaços das pontas; busca vazia é ignorada. */
export const searchQuerySchema = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined);
