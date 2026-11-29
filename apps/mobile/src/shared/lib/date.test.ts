import { formatDate, fromIsoDate, isOverdue, toIsoDate } from "./date";

describe("date", () => {
  it("formatDate não desloca o dia pelo fuso", () => {
    expect(formatDate("2026-01-01")).toBe("01/01/2026");
    expect(formatDate("2026-12-31")).toBe("31/12/2026");
  });

  it("toIsoDate usa a data local", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("fromIsoDate e toIsoDate são inversas", () => {
    expect(toIsoDate(fromIsoDate("2026-02-28"))).toBe("2026-02-28");
  });

  it("isOverdue compara com hoje", () => {
    const today = new Date(2026, 10, 29);
    expect(isOverdue("2026-11-28", today)).toBe(true);
    expect(isOverdue("2026-11-29", today)).toBe(false);
    expect(isOverdue(null, today)).toBe(false);
  });
});
