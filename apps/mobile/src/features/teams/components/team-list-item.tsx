import Ionicons from "@expo/vector-icons/Ionicons";
import type { TeamDto } from "@teams-and-tasks/contracts";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { Chip } from "@/shared/ui";

export interface TeamListItemProps {
  team: TeamDto;
  onPress: () => void;
}

/** Linha da lista: o nome como chip na cor do time e a descrição abaixo. */
export function TeamListItem({ team, onPress }: Readonly<TeamListItemProps>) {
  const muted = useCSSVariable("--color-muted");
  const label = team.description ? `${team.name}, ${team.description}` : team.name;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Abre a edição do time"
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-xl border border-border bg-surface p-4 active:opacity-80"
    >
      <View className="flex-1 items-start gap-2">
        <Chip label={team.name} colorHex={team.colorHex} />
        {team.description ? (
          <Text className="text-sm text-muted" numberOfLines={2}>
            {team.description}
          </Text>
        ) : null}
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={typeof muted === "string" ? muted : undefined}
      />
    </Pressable>
  );
}
