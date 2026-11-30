import { TASK_LIMITS } from "@teams-and-tasks/contracts";
import { Controller } from "react-hook-form";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ErrorState, Loading, RefreshErrorBanner, TextField } from "@/shared/ui";
import { DueDateField } from "../components/due-date-field";
import { StatusButton } from "../components/status-button";
import { TeamsField } from "../components/teams-field";
import { useTaskFormScreen } from "../hooks/use-task-form-screen";

export interface TaskFormScreenProps {
  /** Ausente = criação. */
  taskId?: string;
  /** Criação: time já marcado. */
  presetTeamId?: string;
}

/** Só layout: estado e ações vêm do useTaskFormScreen. */
export function TaskFormScreen({ taskId, presetTeamId }: Readonly<TaskFormScreenProps>) {
  const state = useTaskFormScreen(taskId, presetTeamId);
  const { control, errors, saving, deleting } = state;
  const busy = saving || deleting;
  const { bottom } = useSafeAreaInsets();

  if (state.view === "loading") return <Loading />;

  if (state.view === "error") {
    return (
      <View className="flex-1 bg-background">
        <ErrorState error={state.loadError} onRetry={state.reload} retrying={state.reloading} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 p-4"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {state.refreshFailed ? (
          <RefreshErrorBanner
            error={state.loadError}
            onRetry={state.reload}
            retrying={state.reloading}
          />
        ) : null}

        {state.status ? (
          <View className="flex-row items-center gap-3">
            <Text className="text-sm font-medium text-foreground">Status</Text>
            <StatusButton status={state.status} onChange={state.changeStatus} disabled={busy} />
          </View>
        ) : null}

        <Controller
          control={control}
          name="title"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <TextField
              ref={ref}
              label="Título"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.title?.message}
              maxLength={TASK_LIMITS.TITLE_MAX}
              autoFocus={!state.isEdit}
              returnKeyType="next"
            />
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <TextField
              ref={ref}
              label="Descrição (opcional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.description?.message}
              hint={`${value.length}/${TASK_LIMITS.DESCRIPTION_MAX}`}
              maxLength={TASK_LIMITS.DESCRIPTION_MAX}
              multiline
            />
          )}
        />

        <Controller
          control={control}
          name="dueDate"
          render={({ field: { value, onChange, onBlur } }) => (
            <DueDateField
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              error={errors.dueDate?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="teamIds"
          render={({ field: { value, onChange } }) => (
            <TeamsField
              teams={state.teams}
              loading={state.teamsLoading}
              value={value}
              onChange={onChange}
              error={errors.teamIds?.message}
            />
          )}
        />

        {state.formError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {state.formError}
          </Text>
        ) : null}
      </ScrollView>

      {/* Fixo no rodapé, como nas listas; respeita a área segura inferior. */}
      <View
        className="flex-row gap-3 border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        {state.isEdit ? (
          <Button
            label="Excluir"
            variant="danger"
            onPress={state.remove}
            loading={deleting}
            disabled={busy}
            leftIcon="trash-outline"
            className="flex-1"
          />
        ) : null}
        <Button
          label={state.isEdit ? "Salvar" : "Criar tarefa"}
          onPress={state.submit}
          loading={saving}
          disabled={busy}
          leftIcon="save"
          className="flex-1"
        />
      </View>
    </View>
  );
}
