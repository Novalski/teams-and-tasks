import { z } from "zod";
import { TASK_STATUSES } from "../../../domain/entities/task.js";

const title = z.string().trim().min(1).max(120);
const description = z.string().trim().min(1).max(2000);
const status = z.enum(TASK_STATUSES);
const teamIds = z.array(z.uuid()).max(50);

export const taskParamsSchema = z.object({
  taskId: z.uuid(),
});

export const listTasksQuerySchema = z.object({
  teamId: z.uuid().optional(),
  status: status.optional(),
});

export const createTaskBodySchema = z.object({
  title,
  description,
  teamIds: teamIds.default([]),
  status: status.optional(),
});

export const updateTaskBodySchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
  })
  .refine((body) => body.title !== undefined || body.description !== undefined, {
    error: "Provide at least one field to update",
  });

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
