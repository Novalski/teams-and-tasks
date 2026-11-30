import { useLocalSearchParams } from "expo-router";
import { TaskFormScreen } from "@/features/tasks";

export default function NewTaskRoute() {
  // `?teamId=`: vindo da lista filtrada por time, a tarefa já nasce com ele marcado.
  const { teamId } = useLocalSearchParams<{ teamId?: string }>();
  return <TaskFormScreen presetTeamId={teamId} />;
}
