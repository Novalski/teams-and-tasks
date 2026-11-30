import Ionicons from "@expo/vector-icons/Ionicons";
import type { TeamDto } from "@teams-and-tasks/contracts";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";
import { Button } from "@/shared/ui";
import { type TaskListFilters, withoutModalFilters } from "../filters";
import { TaskFilters } from "./task-filters";

export interface TaskFiltersModalProps {
  visible: boolean;
  /** Filtros aplicados (ponto de partida do rascunho). */
  filters: TaskListFilters;
  /** Times para o select do filtro. */
  teams: readonly TeamDto[];
  today: string;
  onApply: (next: TaskListFilters) => void;
  onClose: () => void;
}

/**
 * Filtros num modal: as escolhas ficam num rascunho e só valem em "Aplicar filtros"
 * (a lista não recarrega a cada toque; fechar descarta).
 */
export function TaskFiltersModal({
  visible,
  filters,
  teams,
  today,
  onApply,
  onClose,
}: Readonly<TaskFiltersModalProps>) {
  const [draft, setDraft] = useState(filters);
  const [background, foreground] = useCSSVariable(["--color-background", "--color-foreground"]);

  // Cada abertura começa dos filtros aplicados.
  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {/* O Modal é outra raiz nativa: precisa do próprio provider de safe area.
          `initialMetrics` evita um quadro vazio enquanto as margens são medidas. */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <SafeAreaView
          edges={["top", "bottom"]}
          style={{
            flex: 1,
            backgroundColor: typeof background === "string" ? background : undefined,
          }}
        >
          <View className="flex-row items-center justify-between border-b border-border px-4 py-3">
            <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">
              Filtros
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar filtros"
              accessibilityHint="Descarta as mudanças não aplicadas"
              hitSlop={8}
              onPress={onClose}
              className="min-h-11 min-w-11 items-center justify-center active:opacity-60"
            >
              <Ionicons
                name="close"
                size={24}
                color={typeof foreground === "string" ? foreground : undefined}
              />
            </Pressable>
          </View>

          <ScrollView className="flex-1" contentContainerClassName="p-4">
            <TaskFilters value={draft} onChange={setDraft} teams={teams} today={today} />
          </ScrollView>

          <View className="flex-row gap-3 border-t border-border p-4">
            <Button
              label="Limpar"
              variant="secondary"
              onPress={() => setDraft(withoutModalFilters(draft))}
              className="flex-1"
            />
            <Button label="Aplicar filtros" onPress={() => onApply(draft)} className="flex-1" />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
