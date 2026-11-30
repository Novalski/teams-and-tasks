import { zodResolver } from "@hookform/resolvers/zod";
import type { TaskStatus, TeamDto } from "@teams-and-tasks/contracts";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { type Control, type FieldErrors, useForm } from "react-hook-form";
import { useTeamOptions } from "@/features/teams";
import { mapServerError } from "@/shared/api/form-errors";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { confirmAsync } from "@/shared/lib/confirm";
import { useToast } from "@/shared/ui";
import {
  TASK_FORM_FIELDS,
  type TaskFormOutput,
  type TaskFormValues,
  taskFormSchema,
  toTaskBody,
  toTaskFormValues,
} from "../schemas/task-form";
import { useChangeTaskStatus } from "./use-change-task-status";
import { useCreateTask, useDeleteTask, useTask, useUpdateTask } from "./use-tasks-queries";

export interface TaskFormScreenState {
  isEdit: boolean;
  /** Criação: sempre "content". Edição: estado do carregamento da tarefa. */
  view: QueryView;
  loadError: unknown;
  /** Edição com dados em cache e falha ao atualizar a tarefa. */
  refreshFailed: boolean;
  reload: () => void;
  reloading: boolean;

  control: Control<TaskFormValues, unknown, TaskFormOutput>;
  errors: FieldErrors<TaskFormValues>;

  teams: TeamDto[];
  teamsLoading: boolean;

  /** Edição: status atual (já com a troca otimista) e a troca pelo StatusButton. */
  status: TaskStatus | null;
  changeStatus: (status: TaskStatus) => void;

  submit: () => void;
  saving: boolean;
  remove: () => void;
  deleting: boolean;
}

/**
 * Regras do formulário de tarefa (criação quando `taskId` é ausente, edição quando presente).
 * `presetTeamId`: na criação, time já marcado (vindo da lista filtrada por time).
 */
export function useTaskFormScreen(taskId?: string, presetTeamId?: string): TaskFormScreenState {
  const router = useRouter();
  const isEdit = Boolean(taskId);
  const taskQuery = useTask(taskId);
  const teamOptions = useTeamOptions();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const changeTaskStatus = useChangeTaskStatus();
  const toast = useToast();

  const form = useForm<TaskFormValues, unknown, TaskFormOutput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: toTaskFormValues(undefined, presetTeamId),
    mode: "onTouched",
  });
  const { reset, setError, handleSubmit, formState } = form;

  // Edição: preenche quando a tarefa chega, sem apagar o que a pessoa já digitou.
  const task = taskQuery.data;
  useEffect(() => {
    if (task && !formState.isDirty) reset(toTaskFormValues(task));
  }, [task, formState.isDirty, reset]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/tasks"));

  const submit = handleSubmit(async (values) => {
    const body = toTaskBody(values);
    try {
      if (taskId) await updateTask.mutateAsync({ id: taskId, body });
      else await createTask.mutateAsync(body);
      toast({
        type: "success",
        message: taskId ? "Tarefa salva." : "Tarefa criada.",
      });
      leave();
    } catch (error) {
      const { fieldErrors, formError: message } = mapServerError(error, {
        fields: TASK_FORM_FIELDS,
        codeToField: { TEAM_NOT_FOUND: "teamIds" },
      });
      for (const { field, message: fieldMessage } of fieldErrors) {
        setError(field, { type: "server", message: fieldMessage }, { shouldFocus: true });
      }
      // Erro geral (sem conexão, servidor...): os de campo já aparecem abaixo de cada campo.
      if (message) toast({ type: "error", message });
    }
  });

  const remove = async () => {
    if (!taskId) return;
    const confirmed = await confirmAsync({
      title: "Excluir tarefa?",
      message: "Esta ação não pode ser desfeita.",
      confirmLabel: "Excluir",
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deleteTask.mutateAsync(taskId);
      toast({ type: "success", message: "Tarefa excluída." });
      leave();
    } catch (error) {
      const { formError: message } = mapServerError(error, { fields: TASK_FORM_FIELDS });
      if (message) toast({ type: "error", message });
    }
  };

  const { view, refreshFailed } = isEdit
    ? getQueryView(taskQuery)
    : { view: "content" as const, refreshFailed: false };

  return {
    isEdit,
    view,
    loadError: taskQuery.error,
    refreshFailed,
    reload: () => void taskQuery.refetch(),
    reloading: taskQuery.isRefetching,

    control: form.control,
    errors: formState.errors,

    teams: teamOptions.data ?? [],
    teamsLoading: teamOptions.isPending,

    status: task?.status ?? null,
    changeStatus: (status) => {
      if (taskId) changeTaskStatus(taskId, status);
    },

    submit: () => void submit(),
    saving: formState.isSubmitting,
    remove: () => void remove(),
    deleting: deleteTask.isPending,
  };
}
