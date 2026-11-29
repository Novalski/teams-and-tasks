import { env } from "@/shared/config/env";
import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { ApiError } from "./api-error";
import { buildUrl, http } from "./http-client";

let fetchMock: ReturnType<typeof mockFetch>["fetchMock"];
let restore: () => void;

beforeEach(() => {
  ({ fetchMock, restore } = mockFetch());
});

afterEach(() => restore());

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("esperava uma falha");
}

describe("buildUrl", () => {
  it("prefixa a API e omite valores vazios na query", () => {
    expect(buildUrl("/tasks", { search: "a b", status: undefined, teamId: "", offset: 0 })).toBe(
      `${env.apiUrl}/api/tasks?search=a%20b&offset=0`,
    );
  });

  it("não adiciona ? sem parâmetros", () => {
    expect(buildUrl("/teams")).toBe(`${env.apiUrl}/api/teams`);
  });
});

describe("http", () => {
  it("GET devolve o envelope da resposta", async () => {
    const body = { data: [{ id: "1" }], meta: { total: 1, limit: 20, offset: 0 } };
    fetchMock.mockResolvedValue(fakeResponse(200, body));

    await expect(http.get("/teams", { query: { limit: 20 } })).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiUrl}/api/teams?limit=20`,
      expect.objectContaining({ method: "GET", body: undefined }),
    );
  });

  it("POST envia JSON com Content-Type", async () => {
    fetchMock.mockResolvedValue(fakeResponse(201, { data: { id: "1" } }));

    await http.post("/teams", { name: "QA", colorHex: "#E53935" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ name: "QA", colorHex: "#E53935" }));
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("204 devolve undefined", async () => {
    fetchMock.mockResolvedValue(fakeResponse(204));
    await expect(http.delete("/teams/1")).resolves.toBeUndefined();
  });

  it("converte o envelope de erro em ApiError com o x-request-id", async () => {
    const details = [{ location: "body", path: "title", message: "Too small" }];
    fetchMock.mockResolvedValue(
      fakeResponse(
        400,
        { error: { code: "VALIDATION_ERROR", message: "Invalid body", details } },
        { "X-Request-Id": "req-123" },
      ),
    );

    const error = await catchError(http.post("/tasks", { title: "ab" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid body",
      details,
      requestId: "req-123",
    });
  });

  it("resposta sem JSON vira UNKNOWN com o status", async () => {
    fetchMock.mockResolvedValue(fakeResponse(502, "<html>Bad Gateway</html>"));

    await expect(http.get("/teams")).rejects.toMatchObject({ status: 502, code: "UNKNOWN" });
  });

  it("falha de rede vira NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    await expect(http.get("/teams")).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  describe("cancelamento", () => {
    beforeEach(() => {
      // Simula o fetch real: rejeita quando o signal é abortado.
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
          }),
      );
    });

    it("estouro do timeout vira TIMEOUT", async () => {
      await expect(http.get("/teams", { timeoutMs: 10 })).rejects.toMatchObject({
        status: 0,
        code: "TIMEOUT",
      });
    });

    it("cancelamento de quem chamou é repassado sem virar ApiError", async () => {
      const controller = new AbortController();
      const promise = http.get("/teams", { signal: controller.signal });
      controller.abort();

      const error = await catchError(promise);
      expect(error).not.toBeInstanceOf(ApiError);
    });
  });
});
