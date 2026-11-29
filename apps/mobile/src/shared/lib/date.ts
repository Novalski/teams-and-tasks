const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2026-12-20` → `20/12/2026`, sem passar por `Date` (que aplicaria o fuso e voltaria um dia). */
export function formatDate(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/** Data local (do aparelho) no formato `YYYY-MM-DD`, para enviar à API. */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** `YYYY-MM-DD` → `Date` à meia-noite local (para o date picker). */
export function fromIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Prazo anterior a hoje. Strings ISO comparam na ordem cronológica. */
export function isOverdue(dueDate: string | null, today: Date = new Date()): boolean {
  return dueDate !== null && dueDate < toIsoDate(today);
}
