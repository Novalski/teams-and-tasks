import { useLocalSearchParams } from "expo-router";
import { TaskDetailScreen } from "@/features/tasks";

export default function TaskDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TaskDetailScreen taskId={id} />;
}
