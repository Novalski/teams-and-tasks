import { COLOR_HEX_REGEX, TEAM_LIMITS } from "@teams-and-tasks/contracts";
import { Controller } from "react-hook-form";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Chip, ErrorState, Loading, RefreshErrorBanner, TextField } from "@/shared/ui";
import { ColorPicker } from "../components/color-picker";
import { useTeamFormScreen } from "../hooks/use-team-form-screen";

export interface TeamFormScreenProps {
  /** Ausente = criação. */
  teamId?: string;
}

/** Só layout: estado e ações vêm do useTeamFormScreen. */
export function TeamFormScreen({ teamId }: Readonly<TeamFormScreenProps>) {
  const state = useTeamFormScreen(teamId);
  const { control, errors, preview, saving, deleting } = state;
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

        <Controller
          control={control}
          name="name"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <TextField
              ref={ref}
              label="Nome"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
              maxLength={TEAM_LIMITS.NAME_MAX}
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
              maxLength={TEAM_LIMITS.DESCRIPTION_MAX}
              multiline
            />
          )}
        />

        <Controller
          control={control}
          name="colorHex"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <ColorPicker
              ref={ref}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              error={errors.colorHex?.message}
            />
          )}
        />

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">Prévia</Text>
          <View className="flex-row">
            {COLOR_HEX_REGEX.test(preview.colorHex) ? (
              <Chip label={preview.name} colorHex={preview.colorHex} />
            ) : (
              <Chip label={preview.name} />
            )}
          </View>
        </View>

        {state.formError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {state.formError}
          </Text>
        ) : null}

        {/* Navegação, não ação do formulário: fica no conteúdo. */}
        {state.isEdit ? (
          <Button
            label="Ver tarefas do time"
            variant="secondary"
            onPress={state.viewTasks}
            disabled={busy}
            leftIcon="list"
          />
        ) : null}
      </ScrollView>

      {/* Fixo no rodapé, como no formulário de tarefa; respeita a área segura inferior. */}
      <View
        className="flex-row gap-3 border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        {state.isEdit ? (
          <Button
            label="Excluir time"
            variant="danger"
            onPress={state.remove}
            loading={deleting}
            disabled={busy}
            leftIcon="trash-outline"
            className="flex-1"
          />
        ) : null}
        <Button
          label={state.isEdit ? "Salvar alterações" : "Criar time"}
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
