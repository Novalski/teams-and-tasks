import { View } from "react-native";
import { EmptyState } from "@/shared/ui";

export interface TeamFormScreenProps {
  /** Ausente = criação. */
  teamId?: string;
}

// Esqueleto (passo 5): o formulário chega no passo 6.
export function TeamFormScreen({ teamId }: Readonly<TeamFormScreenProps>) {
  return (
    <View className="flex-1 bg-background">
      <EmptyState
        title={teamId ? "Editar time" : "Novo time"}
        description={teamId ? `Time ${teamId} · em construção.` : "Em construção."}
      />
    </View>
  );
}
