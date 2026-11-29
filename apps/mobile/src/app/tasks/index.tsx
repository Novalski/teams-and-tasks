import { useLocalSearchParams } from "expo-router";
import { parseTaskListFilters, type TaskListParams, TasksListScreen } from "@/features/tasks";

export default function TasksListRoute() {
  const params = useLocalSearchParams<TaskListParams>();
  return <TasksListScreen filters={parseTaskListFilters(params)} />;
}
