import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { type Control, type FieldErrors, useForm } from "react-hook-form";
import { mapServerError } from "@/shared/api/form-errors";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { confirmAsync } from "@/shared/lib/confirm";
import {
  TEAM_FORM_FIELDS,
  type TeamFormOutput,
  type TeamFormValues,
  teamFormSchema,
  toTeamBody,
  toTeamFormValues,
} from "../schemas/team-form";
import { useCreateTeam, useDeleteTeam, useTeam, useUpdateTeam } from "./use-teams-queries";

export interface TeamFormScreenState {
  isEdit: boolean;
  /** Criação: sempre "content". Edição: estado do carregamento do time. */
  view: QueryView;
  loadError: unknown;
  /** Edição com dados em cache e falha ao atualizar o time. */
  refreshFailed: boolean;
  reload: () => void;
  reloading: boolean;

  control: Control<TeamFormValues, unknown, TeamFormOutput>;
  errors: FieldErrors<TeamFormValues>;
  /** Para o chip de prévia. */
  preview: { name: string; colorHex: string };
  /** Erro que não pertence a um campo (ex.: sem conexão, time com tarefas). */
  formError: string | null;

  submit: () => void;
  saving: boolean;
  remove: () => void;
  deleting: boolean;
  /** Edição: abre a lista de tarefas filtrada por este time. */
  viewTasks: () => void;
}

/** Regras do formulário de time (criação quando `teamId` é ausente, edição quando presente). */
export function useTeamFormScreen(teamId?: string): TeamFormScreenState {
  const router = useRouter();
  const isEdit = Boolean(teamId);
  const teamQuery = useTeam(teamId);
  const createTeam = useCreateTeam();
  const updateTeam = useUpdateTeam();
  const deleteTeam = useDeleteTeam();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<TeamFormValues, unknown, TeamFormOutput>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: toTeamFormValues(),
    mode: "onTouched",
  });
  const { reset, setError, handleSubmit, watch, formState } = form;

  // Edição: preenche quando o time chega, sem apagar o que a pessoa já digitou.
  const team = teamQuery.data;
  useEffect(() => {
    if (team && !formState.isDirty) reset(toTeamFormValues(team));
  }, [team, formState.isDirty, reset]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/teams"));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const body = toTeamBody(values);
    try {
      if (teamId) await updateTeam.mutateAsync({ id: teamId, body });
      else await createTeam.mutateAsync(body);
      leave();
    } catch (error) {
      const { fieldErrors, formError: message } = mapServerError(error, {
        fields: TEAM_FORM_FIELDS,
        codeToField: { TEAM_NAME_TAKEN: "name" },
      });
      for (const { field, message: fieldMessage } of fieldErrors) {
        setError(field, { type: "server", message: fieldMessage }, { shouldFocus: true });
      }
      setFormError(message);
    }
  });

  const remove = async () => {
    if (!teamId) return;
    const confirmed = await confirmAsync({
      title: "Excluir time?",
      message:
        "Esta ação não pode ser desfeita. Times com tarefas vinculadas não podem ser excluídos.",
      confirmLabel: "Excluir",
      destructive: true,
    });
    if (!confirmed) return;

    setFormError(null);
    try {
      await deleteTeam.mutateAsync(teamId);
      leave();
    } catch (error) {
      setFormError(mapServerError(error, { fields: TEAM_FORM_FIELDS }).formError);
    }
  };

  const { view, refreshFailed } = isEdit
    ? getQueryView(teamQuery)
    : { view: "content" as const, refreshFailed: false };
  const [name, colorHex] = watch(["name", "colorHex"]);

  return {
    isEdit,
    view,
    loadError: teamQuery.error,
    refreshFailed,
    reload: () => void teamQuery.refetch(),
    reloading: teamQuery.isRefetching,

    control: form.control,
    errors: formState.errors,
    preview: { name: name.trim() || "Nome do time", colorHex },
    formError,

    submit: () => void submit(),
    saving: formState.isSubmitting,
    remove: () => void remove(),
    deleting: deleteTeam.isPending,
    // Caminho e parâmetro da rota de tarefas (sem importar a feature tasks).
    viewTasks: () => {
      if (teamId) router.push({ pathname: "/tasks", params: { teamId } });
    },
  };
}
