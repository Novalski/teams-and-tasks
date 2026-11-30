import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useTeamOptions } from "@/features/teams";
import { apiError, taskFixture, teamFixture } from "@/test-utils/fixtures";
import { QueryWrapper } from "@/test-utils/query";
import { createTask, getTask, updateTask } from "../api/tasks-api";
import { TaskFormScreen } from "./task-form-screen";

// Fluxo completo com o hook real: só a API, o roteador, os times e os avisos são mockados.
const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("../api/tasks-api");
jest.mock("@/features/teams", () => ({ useTeamOptions: jest.fn() }));

const api = {
  get: jest.mocked(getTask),
  create: jest.mocked(createTask),
  update: jest.mocked(updateTask),
};
const backend = teamFixture({ name: "Backend", colorHex: "#22AA55" });
const qa = teamFixture({ name: "Qualidade", colorHex: "#E53935" });

async function renderForm(props: { taskId?: string; presetTeamId?: string } = {}) {
  await render(<TaskFormScreen {...props} />, { wrapper: QueryWrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
  jest.mocked(useTeamOptions).mockReturnValue({
    data: [backend, qa],
    isPending: false,
  } as unknown as ReturnType<typeof useTeamOptions>);
});

describe("TaskFormScreen: criação", () => {
  it("valida antes de enviar", async () => {
    await renderForm();

    await fireEvent.press(screen.getByRole("button", { name: "Criar tarefa" }));

    expect(await screen.findByText("O tamanho mínimo do título é 3 caracteres.")).toBeOnTheScreen();
    expect(api.create).not.toHaveBeenCalled();
  });

  it("cria com o corpo do contrato (sem status) e volta", async () => {
    api.create.mockResolvedValue(taskFixture());
    await renderForm();

    expect(screen.queryByRole("button", { name: /^Status:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText("Título"), "  Deploy ");
    await fireEvent.changeText(screen.getByLabelText("Descrição (opcional)"), "Produção");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Qualidade" }));
    await fireEvent.press(screen.getByRole("button", { name: "Criar tarefa" }));

    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith({
        title: "Deploy",
        description: "Produção",
        dueDate: null,
        teamIds: [qa.id],
      }),
    );
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Tarefa criada.")).toBeOnTheScreen();
  });

  it("vindo da lista filtrada por time, já vem com o time marcado", async () => {
    await renderForm({ presetTeamId: backend.id });

    expect(screen.getByRole("checkbox", { name: "Backend" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Qualidade" })).not.toBeChecked();
  });

  it("400 do servidor: erro no campo pelo details[].path", async () => {
    api.create.mockRejectedValue(
      apiError("VALIDATION_ERROR", 400, [
        { path: "title", message: "Too small", location: "body" },
      ]),
    );
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Título"), "Deploy");
    await fireEvent.press(screen.getByRole("button", { name: "Criar tarefa" }));

    expect(await screen.findByText("Valor inválido.")).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it("time excluído enquanto o formulário estava aberto: erro no campo Times", async () => {
    api.create.mockRejectedValue(apiError("TEAM_NOT_FOUND", 404));
    await renderForm({ presetTeamId: backend.id });

    await fireEvent.changeText(screen.getByLabelText("Título"), "Deploy");
    await fireEvent.press(screen.getByRole("button", { name: "Criar tarefa" }));

    expect(await screen.findByText("Time não encontrado.")).toBeOnTheScreen();
  });

  it("sem conexão: aviso geral", async () => {
    api.create.mockRejectedValue(apiError("NETWORK_ERROR", 0));
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText("Título"), "Deploy");
    await fireEvent.press(screen.getByRole("button", { name: "Criar tarefa" }));

    expect(
      await screen.findByRole("alert", { name: "Sem conexão com o servidor." }),
    ).toBeOnTheScreen();
  });
});

describe("TaskFormScreen: edição", () => {
  const task = taskFixture({
    title: "Login",
    description: "Tela",
    status: "in-progress",
    dueDate: "2026-12-20",
    teams: [{ id: backend.id, name: backend.name, colorHex: backend.colorHex }],
  });

  it("preenche com a tarefa e salva com PUT", async () => {
    api.get.mockResolvedValue(task);
    api.update.mockResolvedValue(task);
    await renderForm({ taskId: task.id });

    expect(await screen.findByDisplayValue("Login")).toBeOnTheScreen();
    expect(screen.getByText("20/12/2026")).toBeOnTheScreen();
    expect(screen.getByRole("checkbox", { name: "Backend" })).toBeChecked();

    await fireEvent.changeText(screen.getByLabelText("Título"), "Login novo");
    await fireEvent.press(screen.getByRole("button", { name: "Remover prazo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith(task.id, {
        title: "Login novo",
        description: "Tela",
        dueDate: null,
        teamIds: [backend.id],
      }),
    );
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Tarefa salva.")).toBeOnTheScreen();
  });

  it("edição só tem os campos: status e exclusão ficam na tela de visualizar", async () => {
    api.get.mockResolvedValue(task);
    await renderForm({ taskId: task.id });

    expect(await screen.findByDisplayValue("Login")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Status:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
  });

  it("sem histórico (deep link na edição): salvar abre o detalhe da tarefa", async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    api.get.mockResolvedValue(task);
    api.update.mockResolvedValue(task);
    await renderForm({ taskId: task.id });

    await fireEvent.press(await screen.findByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({
        pathname: "/tasks/[id]",
        params: { id: task.id },
      }),
    );
  });

  it("tarefa não encontrada: tela de erro", async () => {
    api.get.mockRejectedValue(apiError("TASK_NOT_FOUND", 404));
    await renderForm({ taskId: "nada" });

    expect(await screen.findByText("Tarefa não encontrada.")).toBeOnTheScreen();
  });
});
