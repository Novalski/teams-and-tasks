import { render, screen } from "@testing-library/react-native";
import { fakeResponse, mockFetch } from "@/test-utils/fetch";
import { QueryWrapper } from "@/test-utils/query";
import { TeamsListScreen } from "./teams-list-screen";

let fetchMock: ReturnType<typeof mockFetch>["fetchMock"];
let restore: () => void;

beforeEach(() => {
  ({ fetchMock, restore } = mockFetch());
});

afterEach(() => restore());

describe("TeamsListScreen (esqueleto)", () => {
  it("lista os times da API como chips", async () => {
    const teams = [
      { id: "1", name: "Backend", colorHex: "#22AA55" },
      { id: "2", name: "QA", colorHex: "#E53935" },
    ].map((team) => ({ ...team, description: null, createdAt: "", updatedAt: "" }));
    fetchMock.mockResolvedValue(
      fakeResponse(200, { data: teams, meta: { total: 2, limit: 100, offset: 0 } }),
    );

    await render(<TeamsListScreen />, { wrapper: QueryWrapper });

    expect(await screen.findByText("Backend")).toBeOnTheScreen();
    expect(screen.getByText("QA")).toBeOnTheScreen();
    expect(screen.getByText(/2 times/)).toBeOnTheScreen();
  });

  it("mostra o estado de erro sem conexão", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    await render(<TeamsListScreen />, { wrapper: QueryWrapper });

    expect(await screen.findByText("Sem conexão com o servidor.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeOnTheScreen();
  });
});
