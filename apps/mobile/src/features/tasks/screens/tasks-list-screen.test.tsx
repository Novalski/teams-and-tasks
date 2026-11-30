import { fireEvent, render, screen } from "@testing-library/react-native";
import { apiError, taskFixture, teamFixture } from "@/test-utils/fixtures";
import { type TasksListScreenState, useTasksListScreen } from "../hooks/use-tasks-list-screen";
import { TasksListScreen } from "./tasks-list-screen";

jest.mock("../hooks/use-tasks-list-screen");
const mockedHook = jest.mocked(useTasksListScreen);

const backend = teamFixture({ name: "Backend" });
const login = taskFixture({ title: "Tela de login", status: "in-progress" });
const deploy = taskFixture({ title: "Deploy", dueDate: "2026-11-01" });

function state(overrides: Partial<TasksListScreenState> = {}): TasksListScreenState {
  return {
    view: "content",
    tasks: [login, deploy],
    total: 2,
    error: null,
    today: "2026-11-29",
    filters: { statuses: [] },
    filtered: false,
    teams: [backend],
    activeFilterCount: 0,
    filtersOpen: false,
    openFilters: jest.fn(),
    closeFilters: jest.fn(),
    applyFilters: jest.fn(),
    clearFilters: jest.fn(),
    search: "",
    setSearch: jest.fn(),
    searching: false,
    refreshFailed: false,
    refreshing: false,
    refresh: jest.fn(),
    hasMore: false,
    loadingMore: false,
    loadMoreFailed: false,
    loadMore: jest.fn(),
    openTask: jest.fn(),
    changeStatus: jest.fn(),
    newTask: jest.fn(),
    ...overrides,
  };
}

describe("TasksListScreen", () => {
  it("carregando", async () => {
    mockedHook.mockReturnValue(state({ view: "loading", tasks: [] }));
    await render(<TasksListScreen />);

    expect(screen.getByLabelText("Carregando")).toBeOnTheScreen();
  });

  it("lista as tarefas com status e prazo atrasado", async () => {
    mockedHook.mockReturnValue(state());
    await render(<TasksListScreen />);

    expect(screen.getByText("2 tarefas")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Tela de login, Em andamento/ })).toBeOnTheScreen();
    expect(screen.getByText("Atrasada · 01/11/2026")).toBeOnTheScreen();
  });

  it("tocar numa tarefa abre a edição; o botão abre a criação", async () => {
    const current = state();
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /^Deploy/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Nova tarefa" }));

    expect(current.openTask).toHaveBeenCalledWith(deploy.id);
    expect(current.newTask).toHaveBeenCalledTimes(1);
  });

  it("o botão Filtros mostra quantos estão ativos e abre o modal", async () => {
    const current = state({ activeFilterCount: 2 });
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    expect(screen.getByText("Filtros (2)")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Filtros, 2 ativos" }));

    expect(current.openFilters).toHaveBeenCalledTimes(1);
    // Fechado, os chips não aparecem na lista.
    expect(screen.queryByRole("button", { name: "Pendente" })).toBeNull();
  });

  it("modal aberto: escolher e aplicar envia o rascunho", async () => {
    const current = state({
      filtersOpen: true,
      filters: { statuses: ["completed"], sort: "title" },
    });
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    expect(screen.getByRole("button", { name: "Concluída" })).toBeSelected();
    await fireEvent.press(screen.getByRole("button", { name: "Pendente" }));
    await fireEvent.press(screen.getByRole("button", { name: "Time: Todos os times" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Backend" }));
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(current.applyFilters).toHaveBeenCalledWith({
      statuses: ["completed", "pending"],
      teamId: backend.id,
      sort: "title",
    });
  });

  it("digitar na busca atualiza o texto", async () => {
    const current = state();
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    await fireEvent.changeText(screen.getByLabelText("Buscar tarefas"), "login");

    expect(current.setSearch).toHaveBeenCalledWith("login");
  });

  it("sem tarefas e sem filtros: aponta para o botão fixo de criação", async () => {
    const current = state({ tasks: [], total: 0 });
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    expect(screen.getByText("Nenhuma tarefa")).toBeOnTheScreen();
    expect(screen.getByText("Toque em “Nova tarefa” para criar a primeira.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Criar tarefa" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Nova tarefa" }));
    expect(current.newTask).toHaveBeenCalledTimes(1);
  });

  it("o botão de criação fica fora da lista (fixo no rodapé)", async () => {
    mockedHook.mockReturnValue(state());
    await render(<TasksListScreen />);

    const createButton = screen.getByRole("button", { name: "Nova tarefa" });
    const list = screen.getByTestId("tasks-list");
    expect(list).not.toContainElement(createButton);
    expect(list).toContainElement(screen.getByLabelText("Buscar tarefas"));
  });

  it("sem resultado com filtros: oferece limpar", async () => {
    const current = state({
      tasks: [],
      total: 0,
      filters: { statuses: ["cancelled"] },
      filtered: true,
    });
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    expect(screen.getByText("Nenhuma tarefa com esses filtros")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Criar tarefa" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(current.clearFilters).toHaveBeenCalledTimes(1);
  });

  it("atualização falhou: mantém a lista e mostra o aviso", async () => {
    mockedHook.mockReturnValue(state({ refreshFailed: true, error: apiError("NETWORK_ERROR", 0) }));
    await render(<TasksListScreen />);

    expect(screen.getByText("Não foi possível atualizar.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Deploy/ })).toBeOnTheScreen();
  });

  it("próxima página falhou: rodapé com nova tentativa", async () => {
    const current = state({ loadMoreFailed: true, hasMore: true });
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(current.loadMore).toHaveBeenCalledTimes(1);
  });

  it("sem dados e com erro: tela de erro", async () => {
    mockedHook.mockReturnValue(
      state({ view: "error", tasks: [], error: apiError("NETWORK_ERROR", 0) }),
    );
    await render(<TasksListScreen />);

    expect(screen.getByText("Sem conexão com o servidor.")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Buscar tarefas")).toBeNull();
  });

  it("carregando mais: indicador no fim da lista", async () => {
    mockedHook.mockReturnValue(state({ loadingMore: true, hasMore: true }));
    await render(<TasksListScreen />);

    expect(screen.getByLabelText("Carregando mais tarefas")).toBeOnTheScreen();
  });

  it("o StatusButton do card troca o status daquela tarefa", async () => {
    const current = state();
    mockedHook.mockReturnValue(current);
    await render(<TasksListScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Status: Em andamento" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Concluída" }));

    expect(current.changeStatus).toHaveBeenCalledWith(login.id, "completed");
  });
});
