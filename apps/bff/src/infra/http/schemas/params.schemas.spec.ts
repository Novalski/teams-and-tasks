import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { idParamsSchema } from "./params.schemas.js";

describe("idParamsSchema", () => {
  it("should accept a uuid and reject anything else", () => {
    const id = randomUUID();

    expect(idParamsSchema.parse({ id })).toEqual({ id });
    expect(idParamsSchema.safeParse({ id: "123" }).success).toBe(false);
  });
});
