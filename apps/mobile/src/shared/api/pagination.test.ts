import { nextOffset } from "./pagination";

describe("nextOffset", () => {
  it("avança pelo limit até alcançar o total", () => {
    expect(nextOffset({ offset: 0, limit: 20, total: 45 })).toBe(20);
    expect(nextOffset({ offset: 20, limit: 20, total: 45 })).toBe(40);
    expect(nextOffset({ offset: 40, limit: 20, total: 45 })).toBeUndefined();
    expect(nextOffset({ offset: 0, limit: 20, total: 0 })).toBeUndefined();
  });
});
