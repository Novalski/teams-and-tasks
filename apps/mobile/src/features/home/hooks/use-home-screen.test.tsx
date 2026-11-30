import { act, renderHook, waitFor } from "@testing-library/react-native";
import { ApiError } from "@/shared/api/api-error";
import { toIsoDate } from "@/shared/lib/date";
import { QueryWrapper } from "@/test-utils/query";
import { getHomeSummary, MOCK_HOME_SUMMARY } from "../api/get-home-summary";
import { useHomeScreen } from "./use-home-screen";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));

jest.mock("../api/get-home-summary", () => ({
  ...jest.requireActual("../api/get-home-summary"),
  getHomeSummary: jest.fn(),
}));
const getSummary = jest.mocked(getHomeSummary);

const networkError = new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Network error" });

async function renderScreenHook() {
  const result = await renderHook(() => useHomeScreen(), { wrapper: QueryWrapper });
  return result.result;
}

describe("useHomeScreen", () => {
  beforeEach(() => {
    mockPush.mockClear();
    getSummary.mockReset();
  });

  it("começa carregando e depois mostra o resumo", async () => {
    getSummary.mockResolvedValue(MOCK_HOME_SUMMARY);
    const result = await renderScreenHook();

    await waitFor(() => expect(result.current.view).toBe("content"));
    expect(result.current.summary).toEqual(MOCK_HOME_SUMMARY);
    expect(result.current.refreshFailed).toBe(false);
    expect(getSummary).toHaveBeenCalledWith(toIsoDate(new Date()));
  });

  it("sem dados e com erro: tela de erro", async () => {
    getSummary.mockRejectedValue(networkError);
    const result = await renderScreenHook();

    await waitFor(() => expect(result.current.view).toBe("error"));
    expect(result.current.error).toBe(networkError);
  });

  it("se a atualização falhar, mantém o resumo e sinaliza", async () => {
    getSummary.mockResolvedValueOnce(MOCK_HOME_SUMMARY).mockRejectedValueOnce(networkError);
    const result = await renderScreenHook();
    await waitFor(() => expect(result.current.view).toBe("content"));

    await act(async () => result.current.refresh());

    await waitFor(() => expect(result.current.refreshFailed).toBe(true));
    expect(result.current.view).toBe("content");
    expect(result.current.summary).toEqual(MOCK_HOME_SUMMARY);
  });

  describe("ações", () => {
    beforeEach(() => getSummary.mockResolvedValue(MOCK_HOME_SUMMARY));

    it.each([
      ["openTeams", "/teams"],
      ["openTasks", "/tasks"],
      ["newTask", "/tasks/new"],
    ] as const)("%s navega para %s", async (action, path) => {
      const result = await renderScreenHook();

      result.current.actions[action]();

      expect(mockPush).toHaveBeenCalledWith(path);
    });

    it("openInProgress e openCancelled abrem a lista filtrada pelo status", async () => {
      const result = await renderScreenHook();

      result.current.actions.openInProgress();
      result.current.actions.openCancelled();

      expect(mockPush).toHaveBeenNthCalledWith(1, {
        pathname: "/tasks",
        params: { status: "in-progress" },
      });
      expect(mockPush).toHaveBeenNthCalledWith(2, {
        pathname: "/tasks",
        params: { status: "cancelled" },
      });
    });

    it("openOverdue filtra pendentes e em andamento com prazo antes de hoje", async () => {
      const result = await renderScreenHook();

      result.current.actions.openOverdue();

      expect(mockPush).toHaveBeenCalledWith({
        pathname: "/tasks",
        params: { status: "pending,in-progress", dueBefore: toIsoDate(new Date()) },
      });
    });
  });
});
