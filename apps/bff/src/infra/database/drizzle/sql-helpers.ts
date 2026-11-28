import { type SQL, type SQLWrapper, sql } from "drizzle-orm";

/**
 * Ordenação alfabética em português (acentos e maiúsculas tratados pelo ICU),
 * independente da collation configurada no banco de cada ambiente.
 */
export function alphabetical(column: SQLWrapper): SQL {
  return sql`${column} collate "pt-BR-x-icu"`;
}

/** Padrão `ILIKE` de busca parcial, tratando `%`, `_` e `\` do termo como texto literal. */
export function containsPattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, "\\$&")}%`;
}

const UNIQUE_VIOLATION = "23505";

/**
 * Indica se o erro (ou uma de suas causas: o Drizzle embrulha o erro do `pg`)
 * é uma violação da constraint/índice único informado.
 */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current instanceof Error; depth++) {
    const { code, constraint: name } = current as Error & { code?: string; constraint?: string };
    if (code === UNIQUE_VIOLATION && name === constraint) return true;
    current = current.cause;
  }

  return false;
}
