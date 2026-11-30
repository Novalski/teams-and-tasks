import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { pageOf, taskFixture } from "@/test-utils/fixtures";
import { listTasks } from "./tasks-api";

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
