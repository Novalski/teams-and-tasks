import { BLACK, readableTextColor, WHITE } from "./color";

describe("readableTextColor", () => {
  it("usa branco em fundos escuros e preto em fundos claros", () => {
    expect(readableTextColor("#000000")).toBe(WHITE);
    expect(readableTextColor("#FFFFFF")).toBe(BLACK);
  });

  it.each([
    ["#3366FF", WHITE], // Frontend
    ["#22AA55", BLACK], // Backend
    ["#FF8800", BLACK], // DevOps
    ["#AA33CC", WHITE], // Experiência do Usuário
    ["#E53935", BLACK], // QA: contraste 4,97 (preto) x 4,23 (branco)
    ["#00ACC1", BLACK], // Dados
  ])("cores do seed: %s → %s", (hex, expected) => {
    expect(readableTextColor(hex)).toBe(expected);
  });

  it("aceita minúsculas e usa preto para valor inválido", () => {
    expect(readableTextColor("#ffffff")).toBe(BLACK);
    expect(readableTextColor("azul")).toBe(BLACK);
  });
});
