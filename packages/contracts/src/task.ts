import { z } from "zod";
import { TASK_LIMITS, TASK_STATUSES } from "./constants.js";

export const taskStatusSchema = z.enum(TASK_STATUSES);

export const taskBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(TASK_LIMITS.TITLE_MIN)
    .max(TASK_LIMITS.TITLE_MAX)
    .describe(`${TASK_LIMITS.TITLE_MIN} a ${TASK_LIMITS.TITLE_MAX} caracteres`),
  description: z.string().trim().max(TASK_LIMITS.DESCRIPTION_MAX).nullish(),
  status: taskStatusSchema.optional(),
  dueDate: z.iso
    .date({ error: "dueDate must be a date like 2026-12-31" })
    .nullish()
    .describe("Data sem horário (YYYY-MM-DD)"),
  teamIds: z
    .array(z.uuid())
    .max(TASK_LIMITS.TEAMS_MAX)
    .describe("Ids dos times (substitui os atuais no PUT)")
    .default([]),
});

export const updateTaskStatusBodySchema = z.object({ status: taskStatusSchema });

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
  status: taskStatusSchema,
  dueDate: z.iso.date().nullable(),
  teams: z.array(taskTeamResponseSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** O que o cliente envia (antes de trim e defaults). */
export type TaskBodyInput = z.input<typeof taskBodySchema>;
/** O que o servidor recebe após a validação. */
export type TaskBody = z.output<typeof taskBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof updateTaskStatusBodySchema>;
export type TaskTeamDto = z.infer<typeof taskTeamResponseSchema>;
export type TaskDto = z.infer<typeof taskResponseSchema>;
