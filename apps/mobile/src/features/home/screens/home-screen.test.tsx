import { fireEvent, render, screen } from "@testing-library/react-native";
import { ApiError } from "@/shared/api/api-error";
import { MOCK_HOME_SUMMARY } from "../api/get-home-summary";
import { type HomeScreenState, useHomeScreen } from "../hooks/use-home-screen";
import { HomeScreen } from "./home-screen";

jest.mock("../hooks/use-home-screen");
const mockedUseHomeScreen = jest.mocked(useHomeScreen);

const networkError = new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Network error" });

function state(overrides: Partial<HomeScreenState> = {}): HomeScreenState {
  return {
    view: "content",
    summary: MOCK_HOME_SUMMARY,
    error: null,
    refreshFailed: false,
    refreshing: false,
    refresh: jest.fn(),
    actions: {
      openTeams: jest.fn(),
      openTasks: jest.fn(),
      openInProgress: jest.fn(),
      openCancelled: jest.fn(),
      openOverdue: jest.fn(),
      newTask: jest.fn(),
    },
    ...overrides,
  };
}

describe("HomeScreen", () => {
  it("carregando", async () => {
    mockedUseHomeScreen.mockReturnValue(state({ view: "loading", summary: undefined }));
    await render(<HomeScreen />);

    expect(screen.getByLabelText("Carregando")).toBeOnTheScreen();
  });

  it("mostra os cards e o resumo", async () => {
    mockedUseHomeScreen.mockReturnValue(state());
    await render(<HomeScreen />);

    expect(screen.getByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Teams: 3 equipes" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Tasks: 18 tarefas" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "12 Em andamento" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "2 Canceladas" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "4 Atrasadas" })).toBeOnTheScreen();
    expect(screen.queryByText("Não foi possível atualizar.")).toBeNull();
  });

  it("cada card, número e botão chama a sua ação", async () => {
    const current = state();
    mockedUseHomeScreen.mockReturnValue(current);
    await render(<HomeScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /^Teams:/ }));
    await fireEvent.press(screen.getByRole("button", { name: /^Tasks:/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Em andamento$/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Canceladas$/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Atrasadas$/ }));
    await fireEvent.press(screen.getByRole("button", { name: "+ Nova tarefa" }));

    for (const action of Object.values(current.actions)) {
      expect(action).toHaveBeenCalledTimes(1);
    }
  });

  it("atualização falhou: mantém o resumo e mostra o aviso", async () => {
    const current = state({ refreshFailed: true, error: networkError });
    mockedUseHomeScreen.mockReturnValue(current);
    await render(<HomeScreen />);

    expect(screen.getByText("Não foi possível atualizar.")).toBeOnTheScreen();
    expect(screen.getByText("Sem conexão com o servidor.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "12 Em andamento" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(current.refresh).toHaveBeenCalledTimes(1);
  });

  it("sem dados e com erro: tela de erro em vez do conteúdo", async () => {
    mockedUseHomeScreen.mockReturnValue(
      state({ view: "error", summary: undefined, error: networkError }),
    );
    await render(<HomeScreen />);

    expect(screen.getByText("Sem conexão com o servidor.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeOnTheScreen();
    expect(screen.queryByText("Visão geral de equipes e tarefas")).toBeNull();
  });
});
