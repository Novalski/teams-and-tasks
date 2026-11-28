import { z } from "zod";
import { TASK_STATUSES } from "../../../domain/entities/task.js";
import {
  DEFAULT_TASK_SORT,
  TASK_SORT_FIELDS,
  type TaskSort,
  type TaskSortField,
} from "../../../domain/repositories/tasks-repository.js";
import { paginationQuerySchema, searchQuerySchema } from "./list-query.schemas.js";

const title = z.string().trim().min(3).max(120).describe("3 a 120 caracteres");
const description = z.string().trim().max(2000).nullish();
const status = z.enum(TASK_STATUSES);
const dueDate = z.iso
  .date({ error: "dueDate must be a date like 2026-12-31" })
  .nullish()
  .describe("Data sem horário (YYYY-MM-DD)");
const teamIds = z.array(z.uuid()).max(50).describe("Ids dos times (substitui os atuais no PUT)");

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

export const listTasksQuerySchema = paginationQuerySchema.extend({
  teamId: z.uuid().optional().describe("Somente tarefas deste time"),
  status: status.optional().describe("Somente tarefas com este status"),
  search: searchQuerySchema.describe("Busca em title e description"),
  sort,
});

const taskBodySchema = z.object({
  title,
  description,
  status: status.optional(),
  dueDate,
  teamIds: teamIds.default([]),
});

export const createTaskBodySchema = taskBodySchema;

/**
 * PUT: mesmo formato do POST. `description`, `dueDate` e `teamIds` omitidos são limpos;
 * `status` omitido mantém o atual.
 */
export const updateTaskBodySchema = taskBodySchema;

export const updateTaskStatusBodySchema = z.object({
  status,
});

/** Time embutido na tarefa: o suficiente para o chip colorido do app. */
export const taskTeamResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  colorHex: z.string(),
});

export const taskResponseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status,
  dueDate: z.iso.date().nullable(),
  teams: z.array(taskTeamResponseSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TaskResponse = z.infer<typeof taskResponseSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof updateTaskStatusBodySchema>;
