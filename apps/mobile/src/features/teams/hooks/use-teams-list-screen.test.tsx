import { act, renderHook, waitFor } from "@testing-library/react-native";
import { apiError, pageOf, teamFixture } from "@/test-utils/fixtures";
import { QueryWrapper } from "@/test-utils/query";
import { listTeams } from "../api/teams-api";
import { useTeamsListScreen } from "./use-teams-list-screen";
import { nextOffset } from "./use-teams-queries";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("../api/teams-api");
const mockedList = jest.mocked(listTeams);

async function renderScreenHook() {
  const { result } = await renderHook(() => useTeamsListScreen(), { wrapper: QueryWrapper });
  await waitFor(() => expect(result.current.view).toBe("content"));
  return result;
}

describe("nextOffset", () => {
  it("avança pelo limit até alcançar o total", () => {
    expect(nextOffset({ offset: 0, limit: 20, total: 45 })).toBe(20);
    expect(nextOffset({ offset: 20, limit: 20, total: 45 })).toBe(40);
    expect(nextOffset({ offset: 40, limit: 20, total: 45 })).toBeUndefined();
    expect(nextOffset({ offset: 0, limit: 20, total: 0 })).toBeUndefined();
  });
});

describe("useTeamsListScreen", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockedList.mockReset();
  });

  it("carrega a primeira página", async () => {
    const teams = [teamFixture({ name: "Backend" }), teamFixture({ name: "QA" })];
    mockedList.mockResolvedValue(pageOf(teams));

    const result = await renderScreenHook();

    expect(result.current.teams).toEqual(teams);
    expect(result.current.total).toBe(2);
    expect(result.current.hasMore).toBe(false);
    expect(mockedList).toHaveBeenCalledWith(
      { search: "", limit: 20, offset: 0 },
      expect.anything(),
    );
  });

  it("loadMore busca a próxima página e junta à lista", async () => {
    const first = [teamFixture()];
    const second = [teamFixture()];
    mockedList
      .mockResolvedValueOnce(pageOf(first, { total: 21, offset: 0 }))
      .mockResolvedValueOnce(pageOf(second, { total: 21, offset: 20 }));
    const result = await renderScreenHook();
    expect(result.current.hasMore).toBe(true);

    await act(async () => result.current.loadMore());

    await waitFor(() => expect(result.current.teams).toEqual([...first, ...second]));
    expect(mockedList).toHaveBeenLastCalledWith(
      { search: "", limit: 20, offset: 20 },
      expect.anything(),
    );
    expect(result.current.hasMore).toBe(false);
  });

  it("falha na próxima página não esconde a lista nem vira aviso de atualização", async () => {
    const first = [teamFixture()];
    mockedList
      .mockResolvedValueOnce(pageOf(first, { total: 21 }))
      .mockRejectedValueOnce(apiError("NETWORK_ERROR", 0));
    const result = await renderScreenHook();

    await act(async () => result.current.loadMore());

    await waitFor(() => expect(result.current.loadMoreFailed).toBe(true));
    expect(result.current.teams).toEqual(first);
    expect(result.current.refreshFailed).toBe(false);
  });

  it("a busca só é enviada depois do debounce", async () => {
    mockedList.mockResolvedValue(pageOf([teamFixture()]));
    const result = await renderScreenHook();

    // Timers reais: o TanStack Query também agenda notificações com setTimeout.
    await act(async () => result.current.setSearch("  front "));
    expect(result.current.searching).toBe(true);
    expect(mockedList).toHaveBeenCalledTimes(1);

    await waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith(
        { search: "front", limit: 20, offset: 0 },
        expect.anything(),
      ),
    );
    await waitFor(() => expect(result.current.searching).toBe(false));
    expect(result.current.appliedSearch).toBe("front");
  });

  it("atualização que falha mantém a lista e sinaliza", async () => {
    const teams = [teamFixture()];
    mockedList
      .mockResolvedValueOnce(pageOf(teams))
      .mockRejectedValueOnce(apiError("NETWORK_ERROR", 0));
    const result = await renderScreenHook();

    await act(async () => result.current.refresh());

    await waitFor(() => expect(result.current.refreshFailed).toBe(true));
    expect(result.current.view).toBe("content");
    expect(result.current.teams).toEqual(teams);
  });

  it("abre o time e o formulário de criação", async () => {
    mockedList.mockResolvedValue(pageOf([]));
    const result = await renderScreenHook();

    result.current.openTeam("abc");
    result.current.newTeam();

    expect(mockPush).toHaveBeenNthCalledWith(1, {
      pathname: "/teams/[id]",
      params: { id: "abc" },
    });
    expect(mockPush).toHaveBeenNthCalledWith(2, "/teams/new");
  });
});
