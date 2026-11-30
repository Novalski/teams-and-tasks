import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { confirmAsync } from "@/shared/lib/confirm";
import { apiError, taskFixture } from "@/test-utils/fixtures";
import { QueryWrapper } from "@/test-utils/query";
import { deleteTask, getTask, updateTaskStatus } from "../api/tasks-api";
import { TaskDetailScreen } from "./task-detail-screen";

// Fluxo completo com o hook real: só a API, o roteador e a confirmação são mockados.
const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("../api/tasks-api");
jest.mock("@/shared/lib/confirm");

const api = {
  get: jest.mocked(getTask),
  status: jest.mocked(updateTaskStatus),
  delete: jest.mocked(deleteTask),
};
const confirm = jest.mocked(confirmAsync);

const task = taskFixture({
  title: "Tela de login",
  description: "Fluxo com e-mail e senha",
  status: "in-progress",
  dueDate: "2999-12-20",
  teams: [
    { id: "t1", name: "Frontend", colorHex: "#3366FF" },
    { id: "t2", name: "Qualidade", colorHex: "#E53935" },
  ],
  createdAt: "2026-11-20T15:00:00.000Z",
  updatedAt: "2026-11-25T15:00:00.000Z",
});

async function renderDetail(taskId = task.id) {
  await render(<TaskDetailScreen taskId={taskId} />, { wrapper: QueryWrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
  api.get.mockResolvedValue(task);
});

describe("TaskDetailScreen: conteúdo", () => {
  it("mostra título, status, times em selos coloridos, prazo, descrição e datas", async () => {
    await renderDetail();

    expect(await screen.findByRole("header", { name: "Tela de login" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Status: Em andamento" })).toBeOnTheScreen();
    expect(screen.getByText("Frontend").parent).toHaveStyle({ backgroundColor: "#3366FF" });
    expect(screen.getByText("Qualidade").parent).toHaveStyle({ backgroundColor: "#E53935" });
    expect(screen.getByText("20/12/2999")).toBeOnTheScreen();
    expect(screen.getByText("Fluxo com e-mail e senha")).toBeOnTheScreen();
    expect(
      screen.getByText(/^Criada em \d{2}\/11\/2026 · Atualizada em \d{2}\/11\/2026$/),
    ).toBeOnTheScreen();
    expect(api.get).toHaveBeenCalledWith(task.id, expect.any(AbortSignal));
  });

  it("sem time, sem prazo e sem descrição", async () => {
    api.get.mockResolvedValue(taskFixture({ title: "Ideia" }));
    await renderDetail();

    expect(await screen.findByText("Sem time")).toBeOnTheScreen();
    expect(screen.getByText("Sem prazo")).toBeOnTheScreen();
    expect(screen.getByText("Sem descrição")).toBeOnTheScreen();
  });

  it("prazo antes de hoje numa tarefa aberta: marcada como atrasada", async () => {
    api.get.mockResolvedValue(taskFixture({ status: "pending", dueDate: "2020-01-10" }));
    await renderDetail();

    expect(await screen.findByText("Atrasada · 10/01/2020")).toBeOnTheScreen();
  });

  it("tarefa não encontrada: tela de erro", async () => {
    api.get.mockRejectedValue(apiError("TASK_NOT_FOUND", 404));
    await renderDetail("nada");

    expect(await screen.findByText("Tarefa não encontrada.")).toBeOnTheScreen();
  });
});

describe("TaskDetailScreen: ações rápidas", () => {
  it("alterar status: muda na hora, grava com PATCH e avisa", async () => {
    api.status.mockResolvedValue({ ...task, status: "completed" });
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Status: Em andamento" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Concluída" }));

    expect(await screen.findByRole("button", { name: "Status: Concluída" })).toBeOnTheScreen();
    expect(api.status).toHaveBeenCalledWith(task.id, "completed");
    expect(await screen.findByLabelText("Status alterado para Concluída.")).toBeOnTheScreen();
  });

  it("status recusado: volta ao anterior e avisa", async () => {
    api.status.mockRejectedValue(apiError("NETWORK_ERROR", 0));
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Status: Em andamento" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Cancelada" }));

    expect(
      await screen.findByRole("alert", {
        name: "Não foi possível alterar o status. Sem conexão com o servidor.",
      }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Status: Em andamento" })).toBeOnTheScreen();
  });

  it("editar abre a rota de edição da tarefa", async () => {
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Editar" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/tasks/[id]/edit",
      params: { id: task.id },
    });
  });

  it("excluir pede confirmação; cancelar não exclui", async () => {
    confirm.mockResolvedValue(false);
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(api.delete).not.toHaveBeenCalled();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it("excluir confirmado: exclui, avisa e volta, sem buscar a tarefa de novo", async () => {
    api.delete.mockResolvedValue(undefined);
    confirm.mockResolvedValue(true);
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith(task.id));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText("Tarefa excluída.")).toBeOnTheScreen();
    // A tela continua com o último dado enquanto sai (sem 404 nem carregamento).
    expect(screen.getByRole("header", { name: "Tela de login" })).toBeOnTheScreen();
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it("excluir aberto por deep link (sem lista atrás): vai para a lista", async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    api.delete.mockResolvedValue(undefined);
    confirm.mockResolvedValue(true);
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/tasks"));
  });

  it("exclusão recusada: aviso de erro e continua na tela", async () => {
    api.delete.mockRejectedValue(apiError("NETWORK_ERROR", 0));
    confirm.mockResolvedValue(true);
    await renderDetail();

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir" }));

    expect(
      await screen.findByRole("alert", { name: "Sem conexão com o servidor." }),
    ).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(screen.getByRole("header", { name: "Tela de login" })).toBeOnTheScreen();
  });
});
