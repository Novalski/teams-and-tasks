import type { PageMeta } from "@teams-and-tasks/contracts";

/** Próximo offset para o scroll infinito, ou `undefined` quando a última página já chegou. */
export function nextOffset({ offset, limit, total }: PageMeta): number | undefined {
  const next = offset + limit;
  return next < total ? next : undefined;
}
