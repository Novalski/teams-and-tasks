import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { summaryFixture } from "@/test-utils/fixtures";
import { getHomeSummary } from "./get-home-summary";

let fetchMock: ReturnType<typeof mockFetch>["fetchMock"];
let restore: () => void;

beforeEach(() => {
  ({ fetchMock, restore } = mockFetch());
});
afterEach(() => restore());

describe("getHomeSummary", () => {
  it("envia a data local e devolve o resumo do envelope", async () => {
    const summary = summaryFixture({ overdue: 1 });
    fetchMock.mockResolvedValue(fakeResponse(200, { data: summary }));

    await expect(getHomeSummary("2026-11-30")).resolves.toEqual(summary);
    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/summary\?today=2026-11-30$/);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "GET" });
  });

  it("propaga o erro da API", async () => {
    fetchMock.mockResolvedValue(
      fakeResponse(400, { error: { code: "VALIDATION_ERROR", message: "today" } }),
    );

    await expect(getHomeSummary("x")).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
