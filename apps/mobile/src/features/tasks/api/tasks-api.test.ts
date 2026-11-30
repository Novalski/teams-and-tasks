import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, taskFixture } from "@/test-utils/fixtures";
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from "./tasks-api";

let fetchMock: ReturnType<typeof mockFetch>["fetchMock"];
let restore: () => void;

beforeEach(() => {
  ({ fetchMock, restore } = mockFetch());
});
afterEach(() => restore());

const lastUrl = () => decodeURIComponent(String(fetchMock.mock.calls.at(-1)?.[0]));

describe("listTasks", () => {
  it("só paginação quando não há filtros", async () => {
    const page = pageOf([taskFixture()]);
    fetchMock.mockResolvedValue(fakeResponse(200, page));

    await expect(listTasks({ statuses: [], limit: 20, offset: 0 })).resolves.toEqual(page);
    expect(lastUrl()).toMatch(/\/api\/tasks\?limit=20&offset=0$/);
  });

  it("envia cada filtro no formato aceito pelo BFF", async () => {
    fetchMock.mockResolvedValue(fakeResponse(200, pageOf([])));

    await listTasks({
      statuses: ["pending", "in-progress"],
      teamId: "9661f8c4-bb0b-40ec-9c6f-8fc0167b7961",
      dueBefore: "2026-11-29",
      search: "login",
      sort: "dueDate",
      limit: 20,
      offset: 40,
    });

    expect(lastUrl()).toMatch(
      /\/api\/tasks\?status=pending,in-progress&teamId=9661f8c4-bb0b-40ec-9c6f-8fc0167b7961&dueBefore=2026-11-29&search=login&sort=dueDate&limit=20&offset=40$/,
    );
  });
});

function lastCall() {
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: String(url), method: init?.method, body: init?.body };
}

const body = {
  title: "Deploy",
  description: null,
  dueDate: "2026-12-20",
  teamIds: ["9661f8c4-bb0b-40ec-9c6f-8fc0167b7961"],
};

describe("tarefa individual", () => {
  it("getTask devolve a tarefa do envelope", async () => {
    const task = taskFixture();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: task }));

    await expect(getTask(task.id)).resolves.toEqual(task);
    expect(lastCall()).toMatchObject({ method: "GET" });
    expect(lastCall().url).toMatch(new RegExp(`/api/tasks/${task.id}$`));
  });

  it("createTask faz POST com o corpo", async () => {
    const task = taskFixture({ title: "Deploy" });
    fetchMock.mockResolvedValue(fakeResponse(201, { data: task }));

    await expect(createTask(body)).resolves.toEqual(task);
    expect(lastCall()).toMatchObject({ method: "POST", body: JSON.stringify(body) });
    expect(lastCall().url).toMatch(/\/api\/tasks$/);
  });

  it("updateTask faz PUT na tarefa", async () => {
    const task = taskFixture();
    fetchMock.mockResolvedValue(fakeResponse(200, { data: task }));

    await expect(updateTask(task.id, body)).resolves.toEqual(task);
    expect(lastCall()).toMatchObject({ method: "PUT", body: JSON.stringify(body) });
    expect(lastCall().url).toMatch(new RegExp(`/api/tasks/${task.id}$`));
  });

  it("updateTaskStatus faz PATCH só com o status", async () => {
    const task = taskFixture({ status: "completed" });
    fetchMock.mockResolvedValue(fakeResponse(200, { data: task }));

    await expect(updateTaskStatus(task.id, "completed")).resolves.toEqual(task);
    expect(lastCall()).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ status: "completed" }),
    });
    expect(lastCall().url).toMatch(new RegExp(`/api/tasks/${task.id}/status$`));
  });

  it("deleteTask faz DELETE e aceita 204", async () => {
    fetchMock.mockResolvedValue(fakeResponse(204));

    await expect(deleteTask("abc")).resolves.toBeUndefined();
    expect(lastCall()).toMatchObject({ method: "DELETE" });
    expect(lastCall().url).toMatch(/\/api\/tasks\/abc$/);
  });
});
