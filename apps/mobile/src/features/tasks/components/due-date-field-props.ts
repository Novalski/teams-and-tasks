// Fora de due-date-field.tsx: no web, "./due-date-field" resolve para o arquivo .web.tsx.
export interface DueDateFieldProps {
  /** `YYYY-MM-DD` ou `null` (sem prazo). */
  value: string | null;
  onChange: (value: string | null) => void;
  onBlur?: () => void;
  error?: string;
}

export const DUE_DATE_LABEL = "Prazo (opcional)";
