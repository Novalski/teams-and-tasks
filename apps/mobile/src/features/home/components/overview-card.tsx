import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

export interface OverviewCardProps {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  /** Ex.: "3 equipes". */
  description: string;
  onPress: () => void;
}

/** Card da Home que leva a uma lista (Teams, Tasks). */
export function OverviewCard({ icon, title, description, onPress }: Readonly<OverviewCardProps>) {
  const primary = useCSSVariable("--color-primary");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${description}`}
      onPress={onPress}
      className="flex-1 gap-2 rounded-xl border border-border bg-surface p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-2">
        <Ionicons name={icon} size={22} color={typeof primary === "string" ? primary : undefined} />
        <Text className="text-base font-semibold text-foreground">{title}</Text>
      </View>
      <Text className="text-muted">{description}</Text>
    </Pressable>
  );
}
