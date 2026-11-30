import AntDesignIcon from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { TeamDto } from "@teams-and-tasks/contracts";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

export interface TeamListItemProps {
  team: TeamDto;
  /** Toque no card: abre as tarefas do time. */
  onPress: () => void;
  /** Botão de lápis: abre a edição do time. */
  onEdit: () => void;
}

/**
 * Linha da lista: ícone e nome na cor do time, descrição abaixo. Tocar no card abre as tarefas
 * do time; o lápis, fora da área do card, abre a edição (um botão dentro de outro não seria
 * alcançável pelo leitor de tela).
 */
export function TeamListItem({ team, onPress, onEdit }: Readonly<TeamListItemProps>) {
  const muted = useCSSVariable("--color-muted");
  const iconColor = typeof muted === "string" ? muted : undefined;
  const label = team.description ? `${team.name}, ${team.description}` : team.name;

  return (
    <View className="flex-row items-center rounded-xl border border-border bg-surface">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Abre as tarefas do time"
        onPress={onPress}
        className="flex-1 flex-row items-center gap-3 p-4 active:opacity-80"
      >
        <View className="flex-1 items-start gap-2">
          <View className="flex flex-row items-center gap-2">
            <AntDesignIcon name="team" color={team.colorHex} size={32} />
            <Text className="text-lg" style={{ color: team.colorHex }}>
              {team.name}
            </Text>
          </View>
          {team.description ? (
            <Text className="text-sm text-muted" numberOfLines={2}>
              {team.description}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={20} color={iconColor} />
      </Pressable>

      <View className="h-10 w-px bg-border" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${team.name}`}
        accessibilityHint="Abre a edição do time"
        onPress={onEdit}
        className="min-h-11 min-w-14 items-center justify-center self-stretch active:opacity-60"
      >
        <Ionicons name="create-outline" size={22} color={iconColor} />
      </Pressable>
    </View>
  );
}
