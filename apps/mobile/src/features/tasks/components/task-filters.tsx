import { TASK_STATUSES, type TeamDto } from "@teams-and-tasks/contracts";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Chip, Select } from "@/shared/ui";
import {
  DEFAULT_TASK_SORT,
  TASK_SORT_OPTIONS,
  type TaskListFilters,
  withOverdueToggled,
  withStatusToggled,
  withTeam,
} from "../filters";
import { StatusBadge } from "./status-badge";

export interface TaskFiltersProps {
  value: TaskListFilters;
  onChange: (next: TaskListFilters) => void;
  /** Times para o select; vazio esconde o campo. */
  teams: readonly TeamDto[];
  /** Data local de hoje (YYYY-MM-DD): valor do filtro "Prazo vencido". */
  today: string;
}

function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="text-sm font-semibold text-foreground">
        {title}
      </Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}

/** Chips de filtro e ordenação (controlado: o modal guarda o rascunho). */
export function TaskFilters({ value, onChange, teams, today }: Readonly<TaskFiltersProps>) {
  const sort = value.sort ?? DEFAULT_TASK_SORT;

  return (
    <View className="gap-6">
      <Section title="Status">
        {TASK_STATUSES.map((status) => (
          <StatusBadge
            key={status}
            selected={value.statuses.includes(status)}
            onPress={() => onChange(withStatusToggled(value, status))}
            status={status}
          />
        ))}
      </Section>

      <Section title="Prazo">
        <Chip
          label="Prazo vencido"
          selected={value.dueBefore !== undefined}
          onPress={() => onChange(withOverdueToggled(value, today))}
        />
      </Section>

      {teams.length ? (
        <Select
          label="Time"
          placeholder="Todos os times"
          value={value.teamId}
          options={teams.map((team) => ({
            value: team.id,
            label: team.name,
            colorHex: team.colorHex,
          }))}
          onChange={(teamId) => onChange(withTeam(value, teamId))}
        />
      ) : null}

      <Section title="Ordenar por">
        {TASK_SORT_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={sort === option.value}
            onPress={() => onChange({ ...value, sort: option.value })}
          />
        ))}
      </Section>
    </View>
  );
}
