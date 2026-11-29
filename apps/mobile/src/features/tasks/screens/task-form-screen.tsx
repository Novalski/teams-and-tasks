import { View } from "react-native";
import { EmptyState } from "@/shared/ui";

export interface TaskFormScreenProps {
  /** Ausente = criação. */
  taskId?: string;
}

// Esqueleto (passo 5): o formulário chega no passo 8.
export function TaskFormScreen({ taskId }: Readonly<TaskFormScreenProps>) {
  return (
    <View className="flex-1 bg-background">
      <EmptyState
        title={taskId ? "Editar tarefa" : "Nova tarefa"}
        description={taskId ? `Tarefa ${taskId} · em construção.` : "Em construção."}
      />
    </View>
  );
}
