import { fireEvent, render, screen } from "@testing-library/react-native";
import { apiError, teamFixture } from "@/test-utils/fixtures";
import { type TeamsListScreenState, useTeamsListScreen } from "../hooks/use-teams-list-screen";
import { TeamsListScreen } from "./teams-list-screen";

jest.mock("../hooks/use-teams-list-screen");
const mockedHook = jest.mocked(useTeamsListScreen);

const backend = teamFixture({ name: "Backend", colorHex: "#22AA55", description: "APIs" });
const qa = teamFixture({ name: "QA", colorHex: "#E53935" });

function state(overrides: Partial<TeamsListScreenState> = {}): TeamsListScreenState {
  return {
    view: "content",
    teams: [backend, qa],
    total: 2,
    error: null,
    search: "",
    setSearch: jest.fn(),
    appliedSearch: "",
    searching: false,
    refreshFailed: false,
    refreshing: false,
    refresh: jest.fn(),
    hasMore: false,
    loadingMore: false,
    loadMoreFailed: false,
    loadMore: jest.fn(),
    openTeamTasks: jest.fn(),
    editTeam: jest.fn(),
    newTeam: jest.fn(),
    ...overrides,
  };
}

describe("TeamsListScreen", () => {
  it("carregando", async () => {
    mockedHook.mockReturnValue(state({ view: "loading", teams: [] }));
    await render(<TeamsListScreen />);

    expect(screen.getByLabelText("Carregando")).toBeOnTheScreen();
  });

  it("lista os times com o nome na cor do time e a descrição", async () => {
    mockedHook.mockReturnValue(state());
    await render(<TeamsListScreen />);

    expect(screen.getByText("2 times")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Backend, APIs" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "QA" })).toBeOnTheScreen();
    expect(screen.getByText("Backend")).toHaveStyle({ color: "#22AA55" });
    expect(screen.getByText("QA")).toHaveStyle({ color: "#E53935" });
  });

  it("tocar num time abre as tarefas dele; o lápis abre a edição; o botão abre a criação", async () => {
    const current = state();
    mockedHook.mockReturnValue(current);
    await render(<TeamsListScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "QA" }));
    await fireEvent.press(screen.getByRole("button", { name: "Editar Backend" }));
    await fireEvent.press(screen.getByRole("button", { name: "Novo time" }));

    expect(current.openTeamTasks).toHaveBeenCalledWith(qa.id);
    expect(current.editTeam).toHaveBeenCalledWith(backend.id);
    expect(current.newTeam).toHaveBeenCalledTimes(1);
  });

  it("o lápis fica fora do botão do card (alcançável pelo leitor de tela)", async () => {
    mockedHook.mockReturnValue(state());
    await render(<TeamsListScreen />);

    expect(screen.getByRole("button", { name: "QA" })).not.toContainElement(
      screen.getByRole("button", { name: "Editar QA" }),
    );
  });

  it("digitar na busca atualiza o texto", async () => {
    const current = state();
    mockedHook.mockReturnValue(current);
    await render(<TeamsListScreen />);

    await fireEvent.changeText(screen.getByLabelText("Buscar times"), "qa");

    expect(current.setSearch).toHaveBeenCalledWith("qa");
  });

  it("sem times: aponta para o botão fixo de criação", async () => {
    const current = state({ teams: [], total: 0 });
    mockedHook.mockReturnValue(current);
    await render(<TeamsListScreen />);

    expect(screen.getByText("Nenhum time")).toBeOnTheScreen();
    expect(screen.getByText("Toque em “Novo time” para criar o primeiro.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Criar time" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Novo time" }));
    expect(current.newTeam).toHaveBeenCalledTimes(1);
  });

  it("o botão de criação fica fora da lista (fixo no rodapé)", async () => {
    mockedHook.mockReturnValue(state());
    await render(<TeamsListScreen />);

    const list = screen.getByTestId("teams-list");
    expect(list).not.toContainElement(screen.getByRole("button", { name: "Novo time" }));
    expect(list).toContainElement(screen.getByLabelText("Buscar times"));
  });

  it("busca sem resultado: mensagem com o termo, sem o convite", async () => {
    mockedHook.mockReturnValue(state({ teams: [], total: 0, search: "xyz", appliedSearch: "xyz" }));
    await render(<TeamsListScreen />);

    expect(screen.getByText("Nenhum time encontrado")).toBeOnTheScreen();
    expect(screen.getByText("Nada corresponde a “xyz”.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Criar time" })).toBeNull();
  });

  it("atualização falhou: mantém a lista e mostra o aviso", async () => {
    mockedHook.mockReturnValue(state({ refreshFailed: true, error: apiError("NETWORK_ERROR", 0) }));
    await render(<TeamsListScreen />);

    expect(screen.getByText("Não foi possível atualizar.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "QA" })).toBeOnTheScreen();
  });

  it("próxima página falhou: rodapé com nova tentativa", async () => {
    const current = state({ loadMoreFailed: true, hasMore: true });
    mockedHook.mockReturnValue(current);
    await render(<TeamsListScreen />);

    expect(screen.getByText("Não foi possível carregar mais times.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(current.loadMore).toHaveBeenCalledTimes(1);
  });

  it("sem dados e com erro: tela de erro", async () => {
    mockedHook.mockReturnValue(
      state({ view: "error", teams: [], error: apiError("NETWORK_ERROR", 0) }),
    );
    await render(<TeamsListScreen />);

    expect(screen.getByText("Sem conexão com o servidor.")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Buscar times")).toBeNull();
  });
});
