import { zodResolver } from "@hookform/resolvers/zod";
import type { TeamDto } from "@teams-and-tasks/contracts";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { type Control, type FieldErrors, useForm } from "react-hook-form";
import { useTeamOptions } from "@/features/teams";
import { mapServerError } from "@/shared/api/form-errors";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { useToast } from "@/shared/ui";
import {
  TASK_FORM_FIELDS,
  type TaskFormOutput,
  type TaskFormValues,
  taskFormSchema,
  toTaskBody,
  toTaskFormValues,
} from "../schemas/task-form";
import { useCreateTask, useTask, useUpdateTask } from "./use-tasks-queries";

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

  submit: () => void;
  saving: boolean;
}

/**
 * Regras do formulário de tarefa (criação quando `taskId` é ausente, edição quando presente).
 * `presetTeamId`: na criação, time já marcado (vindo da lista filtrada por time).
 * Status e exclusão ficam na tela de visualizar tarefa (ações rápidas); aqui só os campos.
 */
export function useTaskFormScreen(taskId?: string, presetTeamId?: string): TaskFormScreenState {
  const router = useRouter();
  const isEdit = Boolean(taskId);
  const taskQuery = useTask(taskId);
  const teamOptions = useTeamOptions();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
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

  // Criação volta para a lista; edição, para o detalhe (que já mostra os dados salvos).
  // Sem histórico (deep link), substitui pela tela de destino.
  const leave = () => {
    if (router.canGoBack()) router.back();
    else if (taskId) router.replace({ pathname: "/tasks/[id]", params: { id: taskId } });
    else router.replace("/tasks");
  };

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

    submit: () => void submit(),
    saving: formState.isSubmitting,
  };
}
