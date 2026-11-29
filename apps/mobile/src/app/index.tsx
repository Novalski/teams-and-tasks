import { TASK_STATUSES, type TaskStatus } from "@teams-and-tasks/contracts";
import { Stack } from "expo-router";
import { Text, View } from "react-native";

// Provisória (passo 3): confirma Expo Router, Uniwind e o pacote de contratos.
// Classes completas e estáticas: o Tailwind só gera as classes que encontra escritas no código.
const STATUS_CLASS: Record<TaskStatus, string> = {
  pending: "bg-status-pending",
  "in-progress": "bg-status-in-progress",
  completed: "bg-status-completed",
  cancelled: "bg-status-cancelled",
};

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
      <Stack.Screen options={{ title: "Teams & Tasks" }} />
      <Text className="text-2xl font-bold text-foreground">Teams & Tasks</Text>
      <Text className="text-muted">Status vindos de @teams-and-tasks/contracts:</Text>
      <View className="flex-row flex-wrap justify-center gap-2">
        {TASK_STATUSES.map((status) => (
          <View key={status} className={`rounded-full px-3 py-1 ${STATUS_CLASS[status]}`}>
            <Text className="text-xs font-medium text-white">{status}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
