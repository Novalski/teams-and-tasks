import type { TaskDto, TaskStatus } from "@teams-and-tasks/contracts";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { getErrorMessage } from "@/shared/api/error-messages";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { confirmAsync } from "@/shared/lib/confirm";
import { toIsoDate } from "@/shared/lib/date";
import { useToast } from "@/shared/ui";
import { useChangeTaskStatus } from "./use-change-task-status";
import { useDeleteTask, useTask } from "./use-tasks-queries";

export interface TaskDetailScreenState {
  view: QueryView;
  task: TaskDto | undefined;
  error: unknown;
  /** Dados em cache e a última atualização falhou. */
  refreshFailed: boolean;
  refreshing: boolean;
  refresh: () => void;
  /** Data local de hoje (YYYY-MM-DD), para marcar a tarefa como atrasada. */
  today: string;

  /** Ação rápida: troca otimista, com toast de sucesso ou erro. */
  changeStatus: (status: TaskStatus) => void;
  edit: () => void;
  /** Ação rápida: pede confirmação, exclui e volta para a lista. */
  remove: () => void;
  deleting: boolean;
}

/** Regras da tela de visualizar tarefa: dados, estado e as ações rápidas (status, editar, excluir). */
export function useTaskDetailScreen(taskId: string): TaskDetailScreenState {
  const router = useRouter();
  const toast = useToast();
  const changeTaskStatus = useChangeTaskStatus();
  const deleteTask = useDeleteTask();
  // Depois de excluir, para de buscar (a tarefa não existe mais) e mantém o último dado na tela
  // enquanto ela sai, em vez de piscar o carregamento ou o erro 404.
  const [deleted, setDeleted] = useState(false);
  const query = useTask(taskId, { enabled: !deleted });
  const lastTask = useRef<TaskDto | undefined>(undefined);
  if (query.data) lastTask.current = query.data;
  const task = query.data ?? (deleted ? lastTask.current : undefined);

  const { view, refreshFailed } = deleted
    ? { view: "content" as const, refreshFailed: false }
    : getQueryView(query);

  const remove = async () => {
    const confirmed = await confirmAsync({
      title: "Excluir tarefa?",
      message: "Esta ação não pode ser desfeita.",
      confirmLabel: "Excluir",
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deleteTask.mutateAsync(taskId);
      setDeleted(true);
      toast({ type: "success", message: "Tarefa excluída." });
      // Aberto por deep link (sem lista atrás): vai para a lista.
      if (router.canGoBack()) router.back();
      else router.replace("/tasks");
    } catch (error) {
      toast({ type: "error", message: getErrorMessage(error) });
    }
  };

  return {
    view,
    task,
    error: query.error,
    refreshFailed,
    refreshing: query.isRefetching,
    refresh: () => void query.refetch(),
    today: toIsoDate(new Date()),

    changeStatus: (status) => changeTaskStatus(taskId, status),
    edit: () => router.push({ pathname: "/tasks/[id]/edit", params: { id: taskId } }),
    remove: () => void remove(),
    deleting: deleteTask.isPending,
  };
}
