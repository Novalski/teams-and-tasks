import { useRouter } from "expo-router";
import { View } from "react-native";
import { EmptyState } from "@/shared/ui";

export default function NotFoundRoute() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-background">
      <EmptyState
        title="Tela não encontrada"
        description="O endereço aberto não existe no app."
        actionLabel="Ir para o início"
        onAction={() => router.replace("/")}
      />
    </View>
  );
}
