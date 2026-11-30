/** Ordem importa: é a ordem de `sort=status` e do enum no Postgres. */
export const TASK_STATUSES = ["pending", "in-progress", "completed", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_SORT_FIELDS = ["createdAt", "dueDate", "title", "status"] as const;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;
export const SEARCH_MAX = 100;

/** Limites alinhados às colunas do banco. */
export const TEAM_LIMITS = { NAME_MIN: 3, NAME_MAX: 80, DESCRIPTION_MAX: 500 } as const;
export const TASK_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 2000,
  TEAMS_MAX: 50,
} as const;

export const COLOR_HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;
