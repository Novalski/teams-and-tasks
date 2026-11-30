import {
  TASK_SORT_FIELDS,
  TASK_STATUSES,
  taskBodySchema,
  taskResponseSchema,
  taskStatusSchema,
  taskTeamResponseSchema,
  updateTaskStatusBodySchema,
} from "@teams-and-tasks/contracts";
import { z } from "zod";
import {
  DEFAULT_TASK_SORT,
  type TaskSort,
  type TaskSortField,
} from "../../../domain/repositories/tasks-repository.js";
import { paginationQuerySchema, searchQuerySchema } from "./list-query.schemas.js";

/** `sort=title` (crescente) ou `sort=-title` (decrescente). Padrão: `-createdAt`. */
const sort = z
  .string()
  .regex(new RegExp(`^-?(${TASK_SORT_FIELDS.join("|")})$`), {
    error: `sort must be one of ${TASK_SORT_FIELDS.join(", ")}, optionally prefixed with "-"`,
  })
  .transform(
    (value): TaskSort =>
      value.startsWith("-")
        ? { field: value.slice(1) as TaskSortField, direction: "desc" }
        : { field: value as TaskSortField, direction: "asc" },
  )
  .default(DEFAULT_TASK_SORT)
  .describe(
    `Ordenação: ${TASK_SORT_FIELDS.join(", ")}; prefixo "-" para decrescente. Padrão: -createdAt`,
  );

/** `status=pending` ou `status=pending,in-progress` (repetidos são ignorados). */
const statusList = z
  .string()
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ])
  .pipe(z.array(taskStatusSchema).min(1))
  .optional()
  .describe(`Um ou mais status separados por vírgula: ${TASK_STATUSES.join(", ")}`);

export const listTasksQuerySchema = paginationQuerySchema.extend({
  teamId: z.uuid().optional().describe("Somente tarefas deste time"),
  status: statusList,
  dueBefore: z.iso
    .date()
    .optional()
    .describe("Prazo antes desta data (YYYY-MM-DD, exclusiva); tarefas sem prazo ficam de fora"),
  search: searchQuerySchema.describe("Busca em title e description"),
  sort,
});

export const createTaskBodySchema = taskBodySchema;

/**
 * PUT: mesmo formato do POST. `description`, `dueDate` e `teamIds` omitidos são limpos;
 * `status` omitido mantém o atual.
 */
export const updateTaskBodySchema = taskBodySchema;

export { taskResponseSchema, taskTeamResponseSchema, updateTaskStatusBodySchema };

export type TaskResponse = z.infer<typeof taskResponseSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof updateTaskStatusBodySchema>;
