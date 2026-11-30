import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, teamFixture } from "@/test-utils/fixtures";
import { createTeam, deleteTeam, getTeam, listTeams, updateTeam } from "./teams-api";

let fetchMock: ReturnType<typeof mockFetch>["fetchMock"];
let restore: () => void;

beforeEach(() => {
  ({ fetchMock, restore } = mockFetch());
});
afterEach(() => restore());

function lastCall() {
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: String(url), method: init?.method, body: init?.body };
}

const body = { name: "QA", colorHex: "#E53935", description: null };

describe("teams-api", () => {
  it("listTeams envia busca e paginação e devolve a página", async () => {
    const page = pageOf([teamFixture()], { total: 1 });
    fetchMock.mockResolvedValue(fakeResponse(200, page));

    await expect(listTeams({ search: "qa", limit: 20, offset: 40 })).resolves.toEqual(page);
    expect(lastCall().url).toMatch(/\/api\/teams\?search=qa&limit=20&offset=40$/);
  });

  it("listTeams sem busca não envia o parâmetro vazio", async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, pageOf([])));

    await listTeams({ search: "", limit: 20, offset: 0 });

    expect(lastCall().url).toMatch(/\/api\/teams\?limit=20&offset=0$/);
  });

  it("getTeam devolve o time do envelope", async () => {
    const team = teamFixture();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: team }));

    await expect(getTeam(team.id)).resolves.toEqual(team);
    expect(lastCall()).toMatchObject({ method: "GET" });
    expect(lastCall().url).toMatch(new RegExp(`/api/teams/${team.id}$`));
  });

  it("createTeam faz POST com o corpo", async () => {
    const team = teamFixture(body);
    fetchMock.mockResolvedValue(fakeResponse(201, { data: team }));

    await expect(createTeam(body)).resolves.toEqual(team);
    expect(lastCall()).toMatchObject({ method: "POST", body: JSON.stringify(body) });
  });

  it("updateTeam faz PUT no time", async () => {
    const team = teamFixture(body);
    fetchMock.mockResolvedValue(fakeResponse(200, { data: team }));

    await expect(updateTeam(team.id, body)).resolves.toEqual(team);
    expect(lastCall()).toMatchObject({ method: "PUT", body: JSON.stringify(body) });
    expect(lastCall().url).toMatch(new RegExp(`/api/teams/${team.id}$`));
  });

  it("deleteTeam faz DELETE e aceita 204", async () => {
    fetchMock.mockResolvedValue(fakeResponse(204));

    await expect(deleteTeam("abc")).resolves.toBeUndefined();
    expect(lastCall()).toMatchObject({ method: "DELETE" });
  });

  it("time com tarefas: erro TEAM_HAS_TASKS", async () => {
    fetchMock.mockResolvedValue(
      fakeResponse(409, { error: { code: "TEAM_HAS_TASKS", message: "Team has tasks" } }),
    );

    await expect(deleteTeam("abc")).rejects.toMatchObject({ code: "TEAM_HAS_TASKS", status: 409 });
  });
});
