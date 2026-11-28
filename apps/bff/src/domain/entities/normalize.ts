/** Texto opcional: remove espaços nas pontas e trata vazio/ausente como `null`. */
export function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed || null;
}
