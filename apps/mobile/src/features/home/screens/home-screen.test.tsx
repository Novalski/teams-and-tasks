import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Text } from "react-native";
import { toIsoDate } from "@/shared/lib/date";
import { QueryWrapper } from "@/test-utils/query";
import { MOCK_HOME_SUMMARY } from "../api/get-home-summary";
import { HomeScreen } from "./home-screen";

const Stub = () => <Text>destino</Text>;

async function renderHome() {
  await renderRouter(
    { index: HomeScreen, "teams/index": Stub, "tasks/index": Stub, "tasks/new": Stub },
    { initialUrl: "/", wrapper: QueryWrapper },
  );
  await screen.findByText("Visão geral de equipes e tarefas");
}

describe("HomeScreen", () => {
  it("mostra os cards e o resumo (mock)", async () => {
    await renderHome();

    expect(MOCK_HOME_SUMMARY).toMatchObject({ teams: 3, tasks: 18 });
    expect(screen.getByRole("button", { name: "Teams: 3 equipes" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Tasks: 18 tarefas" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "12 Em andamento" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "2 Canceladas" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "4 Atrasadas" })).toBeOnTheScreen();
  });

  it("card Teams abre a lista de times", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: /^Teams:/ }));

    expect(screen).toHavePathname("/teams");
  });

  it("card Tasks abre a lista de tarefas sem filtro", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: /^Tasks:/ }));

    expect(screen).toHavePathname("/tasks");
    expect(screen).toHaveSearchParams({});
  });

  it("Em andamento filtra por in-progress", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: /Em andamento$/ }));

    expect(screen).toHavePathname("/tasks");
    expect(screen).toHaveSearchParams({ status: "in-progress" });
  });

  it("Canceladas filtra por cancelled", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: /Canceladas$/ }));

    expect(screen).toHaveSearchParams({ status: "cancelled" });
  });

  it("Atrasadas filtra pendentes e em andamento com prazo antes de hoje", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: /Atrasadas$/ }));

    expect(screen).toHavePathname("/tasks");
    expect(screen).toHaveSearchParams({
      status: "pending,in-progress",
      dueBefore: toIsoDate(new Date()),
    });
  });

  it("Nova tarefa abre o formulário", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: "+ Nova tarefa" }));

    expect(screen).toHavePathname("/tasks/new");
  });
});
