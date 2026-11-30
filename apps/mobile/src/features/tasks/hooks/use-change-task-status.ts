import type { TaskStatus } from "@teams-and-tasks/contracts";
import { getErrorMessage } from "@/shared/api/error-messages";
import { showAlert } from "@/shared/lib/confirm";
import { useUpdateTaskStatus } from "./use-tasks-queries";

/** Troca o status (otimista) e avisa se a API recusar; o cache já voltou ao valor anterior. */
export function useChangeTaskStatus() {
  const { mutate } = useUpdateTaskStatus();
  return (id: string, status: TaskStatus) =>
    mutate(
      { id, status },
      {
        onError: (error) => showAlert("Não foi possível alterar o status", getErrorMessage(error)),
      },
    );
}
