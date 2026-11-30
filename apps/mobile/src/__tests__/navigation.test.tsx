import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, summaryFixture, taskFixture, teamFixture } from "@/test-utils/fixtures";

// Usa a pasta de rotas real (com o _layout de verdade) para conferir que cada URL
// chega na tela certa com os parâmetros certos.
// Relativo à raiz do Jest (apps/mobile).
const APP_DIR = "./src/app";

async function open(url: string) {
  await renderRouter(APP_DIR, { initialUrl: url });
}

describe("rotas do app", () => {
  it("/ abre a Home com o resumo do BFF", async () => {
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: summaryFixture({ overdue: 7 }) }));
    try {
      await open("/");

      expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
      expect(screen).toHavePathname("/");
      expect(screen.getByRole("header", { name: "Teams & Tasks" })).toBeOnTheScreen();
      expect(await screen.findByText("7")).toBeOnTheScreen();
      expect(decodeURIComponent(String(fetchMock.mock.calls[0]?.[0]))).toMatch(
        /\/api\/summary\?today=\d{4}-\d{2}-\d{2}$/,
      );
    } finally {
      restore();
    }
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

  it("/tasks/new?teamId= abre a criação com o time marcado", async () => {
    const team = teamFixture({ name: "Backend" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, pageOf([team])));
    try {
      await open(`/tasks/new?teamId=${team.id}`);

      expect(await screen.findByRole("checkbox", { name: "Backend" })).toBeChecked();
      expect(screen.getByRole("button", { name: "Criar tarefa" })).toBeOnTheScreen();
    } finally {
      restore();
    }
  });

  it("/tasks/[id] abre a tela de visualizar tarefa", async () => {
    const task = taskFixture({ title: "Deploy", status: "completed" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: task }));
    try {
      await open(`/tasks/${task.id}`);

      expect(await screen.findByRole("header", { name: "Deploy" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Status: Concluída" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Editar" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Excluir" })).toBeOnTheScreen();
      const urls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(urls).toContainEqual(expect.stringMatching(new RegExp(`/api/tasks/${task.id}$`)));
    } finally {
      restore();
    }
  });

  it("/tasks/[id]/edit abre direto o formulário de edição", async () => {
    const task = taskFixture({ title: "Deploy" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockImplementation(async (url) =>
      fakeResponse(200, String(url).includes("/api/teams") ? pageOf([]) : { data: task }),
    );
    try {
      await open(`/tasks/${task.id}/edit`);

      expect(await screen.findByDisplayValue("Deploy")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Salvar" })).toBeOnTheScreen();
    } finally {
      restore();
    }
  });

  it("lista → visualizar → editar → salvar volta ao detalhe com os dados novos", async () => {
    let task = taskFixture({ title: "Deploy" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockImplementation(async (url, init) => {
      const href = String(url);
      if (init?.method === "PUT") {
        task = { ...task, ...JSON.parse(String(init.body)), teams: [] };
        return fakeResponse(200, { data: task });
      }
      if (href.includes("/api/teams")) return fakeResponse(200, pageOf([]));
      if (href.includes(`/api/tasks/${task.id}`)) return fakeResponse(200, { data: task });
      return fakeResponse(200, pageOf([task]));
    });
    try {
      await open("/tasks");
      await fireEvent.press(await screen.findByRole("button", { name: /^Deploy/ }));
      expect(await screen.findByRole("header", { name: "Deploy" })).toBeOnTheScreen();
      expect(screen).toHavePathname(`/tasks/${task.id}`);

      await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
      expect(screen).toHavePathname(`/tasks/${task.id}/edit`);
      await fireEvent.changeText(await screen.findByDisplayValue("Deploy"), "Deploy em produção");
      await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));

      expect(await screen.findByRole("header", { name: "Deploy em produção" })).toBeOnTheScreen();
      expect(screen).toHavePathname(`/tasks/${task.id}`);
    } finally {
      restore();
    }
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

  it("tocar num time em /teams abre /tasks filtrada por ele", async () => {
    const team = teamFixture({ name: "Backend", description: "APIs" });
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockImplementation(async (url) =>
      fakeResponse(
        200,
        String(url).includes("/api/teams")
          ? pageOf([team])
          : pageOf([taskFixture({ title: "Endpoint de times" })]),
      ),
    );
    try {
      await open("/teams");

      await fireEvent.press(await screen.findByRole("button", { name: "Backend, APIs" }));

      expect(await screen.findByText("Endpoint de times")).toBeOnTheScreen();
      expect(screen).toHavePathname("/tasks");
      expect(screen).toHaveSearchParams({ teamId: team.id });
      const taskUrls = fetchMock.mock.calls
        .map(([url]) => String(url))
        .filter((url) => url.includes("/api/tasks"));
      expect(taskUrls.at(-1)).toContain(`teamId=${team.id}`);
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

  describe("botão Ir para o início", () => {
    function mockApi() {
      const task = taskFixture({ title: "Deploy" });
      const mocked = mockFetch();
      mocked.fetchMock.mockImplementation(async (url) => {
        const href = String(url);
        if (href.includes("/api/summary")) return fakeResponse(200, { data: summaryFixture() });
        if (href.includes("/api/teams")) return fakeResponse(200, pageOf([]));
        if (href.includes(`/api/tasks/${task.id}`)) return fakeResponse(200, { data: task });
        return fakeResponse(200, pageOf([task]));
      });
      return { task, restore: mocked.restore };
    }

    it("não aparece na Home", async () => {
      const { restore } = mockApi();
      try {
        await open("/");

        expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
        expect(screen.queryByRole("button", { name: "Ir para o início" })).toBeNull();
      } finally {
        restore();
      }
    });

    it("de uma tela funda (Home → Tarefas → Tarefa → Editar), volta direto para a Home", async () => {
      const { task, restore } = mockApi();
      try {
        await open("/");
        await fireEvent.press(await screen.findByRole("button", { name: /^Tarefas:/ }));
        await fireEvent.press(await screen.findByRole("button", { name: /^Deploy/ }));
        await fireEvent.press(await screen.findByRole("button", { name: "Editar" }));
        expect(await screen.findByDisplayValue("Deploy")).toBeOnTheScreen();
        expect(screen).toHavePathname(`/tasks/${task.id}/edit`);

        await fireEvent.press(screen.getByRole("button", { name: "Ir para o início" }));

        expect(screen).toHavePathname("/");
        expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
      } finally {
        restore();
      }
    });

    it("aberto por deep link (sem Home na pilha), também chega à Home", async () => {
      const { task, restore } = mockApi();
      try {
        await open(`/tasks/${task.id}/edit`);
        expect(await screen.findByDisplayValue("Deploy")).toBeOnTheScreen();

        await fireEvent.press(screen.getByRole("button", { name: "Ir para o início" }));

        expect(screen).toHavePathname("/");
        expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
      } finally {
        restore();
      }
    });
  });

  it("rota desconhecida mostra a tela de não encontrada e volta ao início", async () => {
    const { fetchMock, restore } = mockFetch();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: summaryFixture() }));
    try {
      await open("/nada-aqui");

      expect(await screen.findByText("Tela não encontrada")).toBeOnTheScreen();
      // O header também tem "Ir para o início" (ícone); aqui, o botão do conteúdo (com texto).
      await fireEvent.press(screen.getByText("Ir para o início"));
      expect(screen).toHavePathname("/");
      expect(await screen.findByText("Visão geral de equipes e tarefas")).toBeOnTheScreen();
    } finally {
      restore();
    }
  });
});
