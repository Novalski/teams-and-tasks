import { type InfiniteData, QueryClientProvider } from "@tanstack/react-query";
import type { PageEnvelope, TaskDto } from "@teams-and-tasks/contracts";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { QUERY_ROOTS } from "@/shared/api/query-roots";
import { apiError, pageOf, taskFixture } from "@/test-utils/fixtures";
import { createTestQueryClient } from "@/test-utils/query";
import { updateTaskStatus } from "../api/tasks-api";
import { taskKeys } from "../query-keys";
import { useUpdateTaskStatus } from "./use-tasks-queries";

jest.mock("../api/tasks-api");
const mockedUpdateStatus = jest.mocked(updateTaskStatus);

type Pages = InfiniteData<PageEnvelope<TaskDto>, number>;

const task = taskFixture({ status: "pending" });
const other = taskFixture({ status: "pending" });
const listKey = taskKeys.list({ statuses: [] });
const filteredKey = taskKeys.list({ statuses: ["pending"] });

function setup() {
  const client = createTestQueryClient();
  const pages: Pages = { pages: [pageOf([task, other])], pageParams: [0] };
  client.setQueryData(listKey, pages);
  client.setQueryData(filteredKey, pages);
  client.setQueryData(taskKeys.detail(task.id), task);
  client.setQueryData([QUERY_ROOTS.home, "summary"], { tasks: 2 });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const statusIn = (key: readonly unknown[]) =>
    client.getQueryData<Pages>(key)?.pages[0]?.data.map((item) => item.status);
  return { client, wrapper, statusIn };
}

describe("useUpdateTaskStatus", () => {
  beforeEach(() => jest.clearAllMocks());

  it("aplica o status na hora em todas as listas e no detalhe, antes da resposta", async () => {
    const { client, wrapper, statusIn } = setup();
    let resolve: (value: TaskDto) => void = () => {};
    mockedUpdateStatus.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = await renderHook(() => useUpdateTaskStatus(), { wrapper });

    await act(async () => result.current.mutate({ id: task.id, status: "completed" }));

    await waitFor(() => expect(statusIn(listKey)).toEqual(["completed", "pending"]));
    expect(statusIn(filteredKey)).toEqual(["completed", "pending"]);
    expect(client.getQueryData<TaskDto>(taskKeys.detail(task.id))?.status).toBe("completed");

    const saved = { ...task, status: "completed" as const, updatedAt: "2026-11-30T10:00:00.000Z" };
    await act(async () => resolve(saved));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(taskKeys.detail(task.id))).toEqual(saved);
  });

  it("se a API recusar, volta o status anterior em todo o cache", async () => {
    const { client, wrapper, statusIn } = setup();
    mockedUpdateStatus.mockRejectedValue(apiError("NETWORK_ERROR", 0));
    const { result } = await renderHook(() => useUpdateTaskStatus(), { wrapper });

    await act(async () => result.current.mutate({ id: task.id, status: "cancelled" }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(statusIn(listKey)).toEqual(["pending", "pending"]);
    expect(statusIn(filteredKey)).toEqual(["pending", "pending"]);
    expect(client.getQueryData<TaskDto>(taskKeys.detail(task.id))?.status).toBe("pending");
  });

  it("no fim invalida listas e o resumo da Home", async () => {
    const { client, wrapper } = setup();
    mockedUpdateStatus.mockResolvedValue({ ...task, status: "completed" });
    const { result } = await renderHook(() => useUpdateTaskStatus(), { wrapper });

    await act(async () => result.current.mutate({ id: task.id, status: "completed" }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await waitFor(() =>
      expect(client.getQueryState([QUERY_ROOTS.home, "summary"])?.isInvalidated).toBe(true),
    );
    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);
  });
});
