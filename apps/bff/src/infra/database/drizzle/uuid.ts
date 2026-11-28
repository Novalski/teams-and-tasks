const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * As colunas de id são do tipo `uuid` no Postgres, que lança erro para valores fora do formato.
 * Os repositórios usam esta checagem para tratar esses ids como "não encontrado",
 * igual à implementação InMemory (princípio de substituição de Liskov).
 */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
