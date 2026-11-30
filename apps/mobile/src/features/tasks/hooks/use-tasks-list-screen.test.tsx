import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useTeamOptions } from "@/features/teams";
import { toIsoDate } from "@/shared/lib/date";
import { apiError, pageOf, taskFixture, teamFixture } from "@/test-utils/fixtures";
import { QueryWrapper } from "@/test-utils/query";
import { listTasks } from "../api/tasks-api";
import type { TaskListParams } from "../filters";
import { useTasksListScreen } from "./use-tasks-list-screen";

const mockRouter = { push: jest.fn(), setParams: jest.fn() };
let mockParams: TaskListParams = {};
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock("../api/tasks-api");
jest.mock("@/features/teams", () => ({ useTeamOptions: jest.fn() }));

const mockedList = jest.mocked(listTasks);
const TEAM_ID = "9661f8c4-bb0b-40ec-9c6f-8fc0167b7961";
const today = toIsoDate(new Date());

async function renderScreenHook() {
  const { result } = await renderHook(() => useTasksListScreen(), { wrapper: QueryWrapper });
  await waitFor(() => expect(result.current.view).toBe("content"));
  return result;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  mockedList.mockResolvedValue(pageOf([taskFixture()]));
  jest.mocked(useTeamOptions).mockReturnValue({
    data: [teamFixture({ name: "Backend" })],
  } as unknown as ReturnType<typeof useTeamOptions>);
});

describe("useTasksListScreen", () => {
  it("lê os filtros da URL e os envia à API", async () => {
    mockParams = { status: "pending,in-progress", dueBefore: "2026-11-29", teamId: TEAM_ID };

    const result = await renderScreenHook();

    expect(result.current.filters).toMatchObject({
      statuses: ["pending", "in-progress"],
      dueBefore: "2026-11-29",
      teamId: TEAM_ID,
    });
    expect(result.current.filtered).toBe(true);
    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: ["pending", "in-progress"],
        dueBefore: "2026-11-29",
        teamId: TEAM_ID,
        limit: 20,
        offset: 0,
      }),
      expect.anything(),
    );
    expect(result.current.teams.map((team) => team.name)).toEqual(["Backend"]);
  });

  it("conta os filtros do modal ativos (busca e ordenação não contam)", async () => {
    mockParams = { status: "pending,completed", teamId: TEAM_ID, search: "x", sort: "title" };

    const result = await renderScreenHook();

    expect(result.current.activeFilterCount).toBe(3);
  });

  it("abre e fecha o modal de filtros", async () => {
    const result = await renderScreenHook();
    expect(result.current.filtersOpen).toBe(false);

    await act(async () => result.current.openFilters());
    expect(result.current.filtersOpen).toBe(true);

    await act(async () => result.current.closeFilters());
    expect(result.current.filtersOpen).toBe(false);
    expect(mockRouter.setParams).not.toHaveBeenCalled();
  });

  it("aplicar envia os filtros para a URL, mantém a busca e fecha o modal", async () => {
    mockParams = { search: "login" };
    const result = await renderScreenHook();
    await act(async () => result.current.openFilters());

    await act(async () =>
      result.current.applyFilters({
        statuses: ["pending", "in-progress"],
        teamId: TEAM_ID,
        dueBefore: today,
        sort: "dueDate",
      }),
    );

    expect(mockRouter.setParams).toHaveBeenCalledWith({
      status: "pending,in-progress",
      teamId: TEAM_ID,
      dueBefore: today,
      search: "login",
      sort: "dueDate",
    });
    expect(result.current.filtersOpen).toBe(false);
  });

  it("limpar remove filtros e busca, mas mantém a ordenação", async () => {
    mockParams = { status: "completed", search: "login", sort: "title" };
    const result = await renderScreenHook();
    expect(result.current.search).toBe("login");

    await act(async () => result.current.clearFilters());

    expect(result.current.search).toBe("");
    expect(mockRouter.setParams).toHaveBeenCalledWith({
      status: undefined,
      teamId: undefined,
      dueBefore: undefined,
      search: undefined,
      sort: "title",
    });
  });

  it("a busca vai para a URL só depois do debounce", async () => {
    const result = await renderScreenHook();

    await act(async () => result.current.setSearch("  login "));
    expect(result.current.searching).toBe(true);
    expect(mockRouter.setParams).not.toHaveBeenCalled();

    await waitFor(() => expect(mockRouter.setParams).toHaveBeenCalledWith({ search: "login" }));
  });

  it("loadMore busca a próxima página e junta à lista", async () => {
    const first = [taskFixture()];
    const second = [taskFixture()];
    mockedList
      .mockResolvedValueOnce(pageOf(first, { total: 21 }))
      .mockResolvedValueOnce(pageOf(second, { total: 21, offset: 20 }));
    const result = await renderScreenHook();

    await act(async () => result.current.loadMore());

    await waitFor(() => expect(result.current.tasks).toEqual([...first, ...second]));
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 20 }),
      expect.anything(),
    );
    expect(result.current.hasMore).toBe(false);
  });

  it("atualização que falha mantém a lista e sinaliza", async () => {
    const tasks = [taskFixture()];
    mockedList
      .mockResolvedValueOnce(pageOf(tasks))
      .mockRejectedValueOnce(apiError("NETWORK_ERROR", 0));
    const result = await renderScreenHook();

    await act(async () => result.current.refresh());

    await waitFor(() => expect(result.current.refreshFailed).toBe(true));
    expect(result.current.tasks).toEqual(tasks);
  });

  it("abre a tarefa e o formulário de criação", async () => {
    const result = await renderScreenHook();

    result.current.openTask("abc");
    result.current.newTask();

    expect(mockRouter.push).toHaveBeenNthCalledWith(1, {
      pathname: "/tasks/[id]",
      params: { id: "abc" },
    });
    expect(mockRouter.push).toHaveBeenNthCalledWith(2, "/tasks/new");
  });

  it("lista filtrada por time: a nova tarefa já leva o time", async () => {
    mockParams = { teamId: TEAM_ID };
    const result = await renderScreenHook();

    result.current.newTask();

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/tasks/new",
      params: { teamId: TEAM_ID },
    });
  });
});
