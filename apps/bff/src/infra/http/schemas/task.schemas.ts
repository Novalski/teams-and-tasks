import { z } from "zod";
import { TASK_STATUSES } from "../../../domain/entities/task.js";

const title = z.string().trim().min(3).max(120);
const description = z.string().trim().max(2000).nullish();
const status = z.enum(TASK_STATUSES);
const dueDate = z.iso.date({ error: "dueDate must be a date like 2026-12-31" }).nullish();
const teamIds = z.array(z.uuid()).max(50);

export const taskParamsSchema = z.object({
  taskId: z.uuid(),
});

export const listTasksQuerySchema = z.object({
  teamId: z.uuid().optional(),
  status: status.optional(),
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

export const assignTaskTeamsBodySchema = z.object({
  teamIds,
});

export type TaskParams = z.infer<typeof taskParamsSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof updateTaskStatusBodySchema>;
export type AssignTaskTeamsBody = z.infer<typeof assignTaskTeamsBodySchema>;
