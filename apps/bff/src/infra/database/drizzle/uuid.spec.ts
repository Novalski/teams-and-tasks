import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isUuid } from "./uuid.js";

describe("isUuid", () => {
  it("should accept uuids in lower and upper case", () => {
    const id = randomUUID();

    expect(isUuid(id)).toBe(true);
    expect(isUuid(id.toUpperCase())).toBe(true);
  });

  it.each([
    "",
    "missing",
    "123",
    "00000000-0000-0000-0000-00000000000",
    "00000000-0000-0000-0000-0000000000000",
    "zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz",
    ` ${"00000000-0000-0000-0000-000000000000"} `,
  ])("should reject %j", (value) => {
    expect(isUuid(value)).toBe(false);
  });
});
