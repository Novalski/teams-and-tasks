import { TEAM_LIMITS, teamBodySchema } from "@teams-and-tasks/contracts";
import { teamFixture } from "@/test-utils/fixtures";
import { DEFAULT_TEAM_COLOR, teamFormSchema, toTeamBody, toTeamFormValues } from "./team-form";

const valid = { name: "Backend", description: "", colorHex: "#22aa55" };

function messages(values: typeof valid) {
  const result = teamFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("teamFormSchema", () => {
  it("aceita valores válidos e tira espaços das pontas", () => {
    expect(teamFormSchema.parse({ ...valid, name: "  Backend  " }).name).toBe("Backend");
  });

  it(`nome com pelo menos ${TEAM_LIMITS.NAME_MIN} caracteres, contados após o trim`, () => {
    const expected = [`O tamanho mínimo do nome é ${TEAM_LIMITS.NAME_MIN} caracteres.`];
    expect(messages({ ...valid, name: "   " })).toEqual(expected);
    expect(messages({ ...valid, name: "QA" })).toEqual(expected);
    expect(messages({ ...valid, name: "  QA  " })).toEqual(expected);
    expect(messages({ ...valid, name: "Ops" })).toEqual([]);
  });

  it("nome e descrição respeitam os limites do contrato", () => {
    expect(messages({ ...valid, name: "a".repeat(TEAM_LIMITS.NAME_MAX + 1) })).toEqual([
      `Use até ${TEAM_LIMITS.NAME_MAX} caracteres.`,
    ]);
    expect(
      messages({ ...valid, description: "a".repeat(TEAM_LIMITS.DESCRIPTION_MAX + 1) }),
    ).toEqual([`Use até ${TEAM_LIMITS.DESCRIPTION_MAX} caracteres.`]);
  });

  it("cor precisa estar no formato #RRGGBB", () => {
    for (const colorHex of ["#fff", "3366FF", "#GG0000", ""]) {
      expect(messages({ ...valid, colorHex })).toEqual(["Use uma cor no formato #RRGGBB."]);
    }
  });
});

describe("conversões", () => {
  it("criação começa vazia com a cor padrão", () => {
    expect(toTeamFormValues()).toEqual({ name: "", description: "", colorHex: DEFAULT_TEAM_COLOR });
  });

  it("edição começa com os valores do time (descrição nula vira texto vazio)", () => {
    const team = teamFixture({ name: "QA", colorHex: "#E53935", description: null });
    expect(toTeamFormValues(team)).toEqual({ name: "QA", description: "", colorHex: "#E53935" });
  });

  it("corpo da API: descrição vazia vira null e hex em maiúsculas", () => {
    expect(toTeamBody(teamFormSchema.parse(valid))).toEqual({
      name: "Backend",
      description: null,
      colorHex: "#22AA55",
    });
  });

  it("o corpo gerado passa no schema do contrato usado pelo BFF", () => {
    const body = toTeamBody(teamFormSchema.parse({ ...valid, description: " Serviços " }));
    expect(teamBodySchema.safeParse(body).success).toBe(true);
  });
});
