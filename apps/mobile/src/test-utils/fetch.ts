/** Resposta mínima com o que o http-client usa: ok, status, headers.get e text(). */
export function fakeResponse(
  status: number,
  body?: unknown,
  headers: Record<string, string> = {},
): Response {
  const normalized = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  const text = body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => normalized[name.toLowerCase()] ?? null },
    text: async () => text,
  } as unknown as Response;
}

/** Substitui o fetch global por um mock; devolve o mock e a função que restaura o original. */
export function mockFetch() {
  const original = globalThis.fetch;
  const fetchMock = jest.fn() as jest.MockedFunction<typeof fetch>;
  globalThis.fetch = fetchMock;
  return { fetchMock, restore: () => (globalThis.fetch = original) };
}
