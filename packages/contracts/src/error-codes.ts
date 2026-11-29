/** Códigos estáveis do envelope `{ error: { code, message, details? } }`. */
export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "BAD_REQUEST",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "TEAM_NOT_FOUND",
  "TASK_NOT_FOUND",
  "ROUTE_NOT_FOUND",
  "TEAM_HAS_TASKS",
  "TEAM_NAME_TAKEN",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
