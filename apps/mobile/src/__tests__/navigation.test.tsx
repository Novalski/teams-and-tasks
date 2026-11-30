import { renderRouter, screen } from "expo-router/testing-library";
import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, teamFixture } from "@/test-utils/fixtures";

// Usa a pasta de rotas real (com o _layout de verdade) para conferir que cada URL
// chega na tela certa com os parâmetros certos.
// Relativo à raiz do Jest (apps/mobile).
const APP_DIR = "./src/app";

async function open(url: string) {
  await renderRouter(APP_DIR, { initialUrl: url });
}

describe("rotas do app", () => {
  it("/ abre a Home", async () => {
    await open("/");

    expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
    expect(screen).toHavePathname("/");
    expect(screen.getByRole("header", { name: "Teams & Tasks" })).toBeOnTheScreen();
  });

  it("/tasks repassa os filtros da URL para a lista", async () => {
    await open("/tasks?status=pending,in-progress&dueBefore=2026-11-29");

    expect(
      await screen.findByText("Filtros: Pendente ou Em andamento · prazo antes de 29/11/2026"),
    ).toBeOnTheScreen();
  });

  it("/tasks/new abre o formulário de criação", async () => {
    await open("/tasks/new");

    expect(await screen.findByText("Nova tarefa", { exact: true })).toBeOnTheScreen();
  });

  it("/tasks/[id] repassa o id", async () => {
    await open("/tasks/42");

    expect(await screen.findByText(/Tarefa 42/)).toBeOnTheScreen();
  });

  it("/teams abre a lista de times da API", async () => {
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, pageOf([teamFixture({ name: "Backend" })])));
    try {
      await open("/teams");

      expect(await screen.findByText("Backend")).toBeOnTheScreen();
      expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/teams\?/);
    } finally {
      restore();
    }
  });

  it("/teams/new abre o formulário de criação de time", async () => {
    await open("/teams/new");

    expect(await screen.findByRole("button", { name: "Criar time" })).toBeOnTheScreen();
  });

  it("/teams/[id] busca o time pelo id e abre a edição", async () => {
    const team = teamFixture({ name: "QA" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: team }));
    try {
      await open(`/teams/${team.id}`);

      expect(await screen.findByDisplayValue("QA")).toBeOnTheScreen();
      expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(new RegExp(`/api/teams/${team.id}$`));
      expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeOnTheScreen();
    } finally {
      restore();
    }
  });

  it("rota desconhecida mostra a tela de não encontrada", async () => {
    await open("/nada-aqui");

    expect(await screen.findByText("Tela não encontrada")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ir para o início" })).toBeOnTheScreen();
  });
});
