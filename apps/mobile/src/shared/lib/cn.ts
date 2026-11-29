/** Junta classes, ignorando valores falsos: cn("p-2", isActive && "bg-primary"). */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
