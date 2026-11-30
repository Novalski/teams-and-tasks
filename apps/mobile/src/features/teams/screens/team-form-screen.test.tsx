import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { confirmAsync } from "@/shared/lib/confirm";
import { apiError, teamFixture } from "@/test-utils/fixtures";
import { QueryWrapper } from "@/test-utils/query";
import { createTeam, deleteTeam, getTeam, updateTeam } from "../api/teams-api";
import { TeamFormScreen } from "./team-form-screen";

// Fluxo completo com o hook real: só a API, o roteador e a confirmação são mockados.
const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("../api/teams-api");
jest.mock("@/shared/lib/confirm");

const api = {
  get: jest.mocked(getTeam),
  create: jest.mocked(createTeam),
  update: jest.mocked(updateTeam),
  delete: jest.mocked(deleteTeam),
};
const confirm = jest.mocked(confirmAsync);

async function renderForm(teamId?: string) {
  await render(<TeamFormScreen teamId={teamId} />, { wrapper: QueryWrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
});

describe("TeamFormScreen: criação", () => {
  it("valida antes de enviar", async () => {
    await renderForm();

    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    expect(await screen.findByText("O tamanho mínimo do nome é 3 caracteres.")).toBeOnTheScreen();
    expect(api.create).not.toHaveBeenCalled();
  });

  it("cria com o corpo do contrato e volta para a lista", async () => {
    api.create.mockResolvedValue(teamFixture());
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "  Mobile ");
    await fireEvent.changeText(screen.getByLabelText("Descrição (opcional)"), "App");
    await fireEvent.press(screen.getByRole("radio", { name: "Cor #00875F" }));
    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith({
        name: "Mobile",
        description: "App",
        colorHex: "#00875F",
      }),
    );
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Time criado.")).toBeOnTheScreen();
  });

  it("sem histórico (deep link), volta substituindo pela lista", async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    api.create.mockResolvedValue(teamFixture());
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Mobile");
    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/teams"));
  });

  it("nome repetido: erro no campo Nome, sem sair da tela", async () => {
    api.create.mockRejectedValue(apiError("TEAM_NAME_TAKEN", 409));
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Backend");
    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    expect(await screen.findByText("Já existe um time com esse nome.")).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it("VALIDATION_ERROR da API marca o campo indicado em details[].path", async () => {
    api.create.mockRejectedValue(
      apiError("VALIDATION_ERROR", 400, [
        { location: "body", path: "colorHex", message: "colorHex must be a hex value" },
      ]),
    );
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Mobile");
    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    expect(await screen.findByText("Valor inválido.")).toBeOnTheScreen();
  });

  it("sem conexão: aviso geral no formulário", async () => {
    api.create.mockRejectedValue(apiError("NETWORK_ERROR", 0));
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Mobile");
    await fireEvent.press(screen.getByRole("button", { name: "Criar time" }));

    expect(
      await screen.findByRole("alert", { name: "Sem conexão com o servidor." }),
    ).toBeOnTheScreen();
  });
});

describe("TeamFormScreen: edição", () => {
  const team = teamFixture({ name: "QA", colorHex: "#E53935", description: "Testes" });

  it("preenche com o time e salva com PUT", async () => {
    api.get.mockResolvedValue(team);
    api.update.mockResolvedValue({ ...team, name: "Quality" });
    await renderForm(team.id);

    expect(await screen.findByDisplayValue("QA")).toBeOnTheScreen();
    expect(screen.getByDisplayValue("Testes")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Cor #E53935" })).toBeChecked();

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Quality");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith(team.id, {
        name: "Quality",
        description: "Testes",
        colorHex: "#E53935",
      }),
    );
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Time salvo.")).toBeOnTheScreen();
  });

  it("Ver tarefas do time abre a lista filtrada por ele", async () => {
    api.get.mockResolvedValue(team);
    await renderForm(team.id);

    await fireEvent.press(await screen.findByRole("button", { name: "Ver tarefas do time" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/tasks",
      params: { teamId: team.id },
    });
  });

  it("criação não mostra Ver tarefas nem Excluir", async () => {
    await renderForm();

    expect(screen.queryByRole("button", { name: "Ver tarefas do time" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir time" })).toBeNull();
  });

  it("time inexistente: tela de erro", async () => {
    api.get.mockRejectedValue(apiError("TEAM_NOT_FOUND", 404));
    await renderForm("nao-existe");

    expect(await screen.findByText("Time não encontrado.")).toBeOnTheScreen();
  });

  it("excluir pede confirmação; cancelando, nada acontece", async () => {
    api.get.mockResolvedValue(team);
    confirm.mockResolvedValue(false);
    await renderForm(team.id);

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir time" }));

    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("excluir confirmado chama a API e volta", async () => {
    api.get.mockResolvedValue(team);
    api.delete.mockResolvedValue(undefined);
    confirm.mockResolvedValue(true);
    await renderForm(team.id);

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir time" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith(team.id));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Time excluído.")).toBeOnTheScreen();
  });

  it("time com tarefas: explica por que não excluiu", async () => {
    api.get.mockResolvedValue(team);
    api.delete.mockRejectedValue(apiError("TEAM_HAS_TASKS", 409));
    confirm.mockResolvedValue(true);
    await renderForm(team.id);

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir time" }));

    expect(
      await screen.findByRole("alert", {
        name: "Este time tem tarefas vinculadas e não pode ser excluído.",
      }),
    ).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
