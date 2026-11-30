import { TASK_LIMITS, type TaskBodyInput, type TaskDto } from "@teams-and-tasks/contracts";
import { z } from "zod";

/**
 * Mesmas regras do `taskBodySchema` do contrato (limites vêm de lá), com mensagens em português
 * e os campos como o formulário os guarda. O status não entra: a tarefa nasce pendente e muda
 * pelo StatusButton.
 */
export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(TASK_LIMITS.TITLE_MIN, `O tamanho mínimo do título é ${TASK_LIMITS.TITLE_MIN} caracteres.`)
    .max(TASK_LIMITS.TITLE_MAX, `Use até ${TASK_LIMITS.TITLE_MAX} caracteres.`),
  description: z
    .string()
    .trim()
    .max(TASK_LIMITS.DESCRIPTION_MAX, `Use até ${TASK_LIMITS.DESCRIPTION_MAX} caracteres.`),
  /** `YYYY-MM-DD` ou `null` (sem prazo). Data passada é aceita: a tarefa fica atrasada. */
  dueDate: z.iso.date("Use uma data válida.").nullable(),
  teamIds: z
    .array(z.string())
    .max(TASK_LIMITS.TEAMS_MAX, `Escolha até ${TASK_LIMITS.TEAMS_MAX} times.`),
});

export type TaskFormValues = z.input<typeof taskFormSchema>;
export type TaskFormOutput = z.output<typeof taskFormSchema>;
export type TaskFormField = keyof TaskFormValues;
export const TASK_FORM_FIELDS: readonly TaskFormField[] = [
  "title",
  "description",
  "dueDate",
  "teamIds",
];

/** Valores iniciais: vazio na criação (com o time vindo da lista filtrada), os da tarefa na edição. */
export function toTaskFormValues(task?: TaskDto, presetTeamId?: string): TaskFormValues {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    dueDate: task?.dueDate ?? null,
    teamIds: task ? task.teams.map((team) => team.id) : presetTeamId ? [presetTeamId] : [],
  };
}

/** Corpo da API (tipado pelo contrato): descrição vazia vira `null`; sem `status` (PUT mantém o atual). */
export function toTaskBody(values: TaskFormOutput): TaskBodyInput {
  return {
    title: values.title,
    description: values.description || null,
    dueDate: values.dueDate,
    teamIds: values.teamIds,
  };
}
