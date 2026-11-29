/** "1 equipe", "3 equipes", "0 equipes". */
export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
