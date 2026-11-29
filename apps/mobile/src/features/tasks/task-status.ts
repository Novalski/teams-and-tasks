import type { TaskStatus } from "@teams-and-tasks/contracts";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Pendente",
  "in-progress": "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};
