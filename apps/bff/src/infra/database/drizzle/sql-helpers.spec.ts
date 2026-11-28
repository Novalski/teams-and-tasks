import { describe, expect, it } from "vitest";
import { containsPattern, isUniqueViolation } from "./sql-helpers.js";

function pgError(code: string, constraint?: string) {
  return Object.assign(new Error("pg"), { code, constraint });
}

describe("containsPattern", () => {
  it("should wrap the term with wildcards", () => {
    expect(containsPattern("api")).toBe("%api%");
  });

  it("should escape LIKE special characters", () => {
    expect(containsPattern("50%_a\\b")).toBe("%50\\%\\_a\\\\b%");
  });
});

describe("isUniqueViolation", () => {
  it("should detect the violation directly or inside a wrapping error", () => {
    const original = pgError("23505", "idx");

    expect(isUniqueViolation(original, "idx")).toBe(true);
    expect(isUniqueViolation(new Error("wrapped", { cause: original }), "idx")).toBe(true);
  });

  it("should ignore other constraints, other codes and non errors", () => {
    expect(isUniqueViolation(pgError("23505", "other"), "idx")).toBe(false);
    expect(isUniqueViolation(pgError("23503", "idx"), "idx")).toBe(false);
    expect(isUniqueViolation("23505", "idx")).toBe(false);
  });
});
