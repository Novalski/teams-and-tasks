import Ionicons from "@expo/vector-icons/Ionicons";
import type { TeamDto } from "@teams-and-tasks/contracts";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { cn } from "@/shared/lib/cn";
import { readableTextColor } from "@/shared/lib/color";

export interface TeamsFieldProps {
  teams: readonly TeamDto[];
  value: readonly string[];
  onChange: (teamIds: string[]) => void;
  error?: string;
  /** Times ainda carregando. */
  loading?: boolean;
}

/** Vários times: cada chip na cor do time; marcado fica preenchido com a cor, desmarcado só com a borda. */
export function TeamsField({ teams, value, onChange, error, loading }: Readonly<TeamsFieldProps>) {
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);

  let content: ReactNode;
  if (loading) content = <Text className="text-sm text-muted">Carregando times…</Text>;
  else if (teams.length === 0)
    content = <Text className="text-sm text-muted">Nenhum time cadastrado.</Text>;
  else {
    content = (
      <View className="flex-row flex-wrap gap-2">
        {teams.map((team) => {
          const checked = value.includes(team.id);
          return (
            <Pressable
              key={team.id}
              accessibilityRole="checkbox"
              accessibilityLabel={team.name}
              accessibilityState={{ checked }}
              hitSlop={4}
              onPress={() => toggle(team.id)}
              className="min-h-9 flex-row items-center gap-1 rounded-full border-2 px-3 active:opacity-80"
              style={{
                borderColor: team.colorHex,
                backgroundColor: checked ? team.colorHex : "transparent",
              }}
            >
              {checked ? (
                <Ionicons name="checkmark" size={14} color={readableTextColor(team.colorHex)} />
              ) : null}
              <Text
                className={cn("text-sm font-semibold", !checked && "text-foreground")}
                style={checked ? { color: readableTextColor(team.colorHex) } : undefined}
                numberOfLines={1}
              >
                {team.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-foreground">
        Times{value.length ? ` (${value.length})` : ""}
      </Text>
      {content}
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
