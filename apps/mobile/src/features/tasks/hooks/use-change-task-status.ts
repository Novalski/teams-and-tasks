import type { TaskStatus } from "@teams-and-tasks/contracts";
import { getErrorMessage } from "@/shared/api/error-messages";
import { useToast } from "@/shared/ui";
import { TASK_STATUS_LABELS } from "../task-status";
import { useUpdateTaskStatus } from "./use-tasks-queries";

/**
 * Troca o status (otimista). Avisa quando a API confirma e quando recusa; na recusa o cache
 * já voltou ao status anterior.
 */
export function useChangeTaskStatus() {
  const { mutate } = useUpdateTaskStatus();
  const toast = useToast();
  return (id: string, status: TaskStatus) =>
    mutate(
      { id, status },
      {
        onSuccess: () =>
          toast({
            type: "success",
            message: `Status alterado para ${TASK_STATUS_LABELS[status]}.`,
          }),
        onError: (error) =>
          toast({
            type: "error",
            message: `Não foi possível alterar o status. ${getErrorMessage(error)}`,
          }),
      },
    );
}
