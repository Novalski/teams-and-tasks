import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, taskFixture, teamFixture } from "@/test-utils/fixtures";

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

  it("/tasks lê os filtros da URL, envia à API e marca os chips", async () => {
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockImplementation(async (url) =>
      fakeResponse(
        200,
        String(url).includes("/api/teams")
          ? pageOf([teamFixture({ name: "Backend" })])
          : pageOf([taskFixture({ title: "Deploy atrasado", dueDate: "2026-11-01" })]),
      ),
    );
    try {
      await open("/tasks?status=pending,in-progress&dueBefore=2026-11-29");

      expect(await screen.findByText("Deploy atrasado")).toBeOnTheScreen();
      const taskUrls = fetchMock.mock.calls
        .map(([url]) => decodeURIComponent(String(url)))
        .filter((url) => url.includes("/api/tasks"));
      expect(taskUrls[0]).toMatch(/status=pending,in-progress&dueBefore=2026-11-29/);
      // 3 filtros ativos: dois status e o prazo.
      await fireEvent.press(screen.getByRole("button", { name: "Filtros, 3 ativos" }));
      expect(screen.getByRole("button", { name: "Pendente" })).toBeSelected();
      expect(screen.getByRole("button", { name: "Em andamento" })).toBeSelected();
      expect(screen.getByRole("button", { name: "Prazo vencido" })).toBeSelected();

      // Filtro alterado no modal só vai para a URL ao aplicar (setParams real do expo-router).
      await fireEvent.press(screen.getByRole("button", { name: "Pendente" }));
      expect(screen).toHaveSearchParams({
        status: "pending,in-progress",
        dueBefore: "2026-11-29",
      });
      await fireEvent.press(screen.getByRole("button", { name: "Aplicar filtros" }));
      expect(screen).toHaveSearchParams({ status: "in-progress", dueBefore: "2026-11-29" });
    } finally {
      restore();
    }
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
