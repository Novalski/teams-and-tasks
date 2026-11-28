const ptBR = new Intl.Collator("pt-BR");

/** Ordem alfabética em português; o Node usa ICU, como o `collate "pt-BR-x-icu"` do Postgres. */
export function compareAlphabetical(a: string, b: string): number {
  return ptBR.compare(a, b);
}

/** Comparação por code point, para valores técnicos (ids, datas ISO). */
export function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/** Busca parcial sem diferenciar maiúsculas (equivalente ao `ILIKE '%termo%'`). */
export function matchesSearch(term: string, ...values: (string | null)[]): boolean {
  const needle = term.toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
}
