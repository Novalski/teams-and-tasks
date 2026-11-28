import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { resolveRequestId } from "./request-id.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function requestWith(headers: IncomingMessage["headers"]) {
  return { headers } as IncomingMessage;
}

describe("resolveRequestId", () => {
  it("should generate a uuid when no id is sent", () => {
    expect(resolveRequestId(requestWith({}))).toMatch(UUID);
  });

  it.each(["abc-123", "trace.id_01", "a".repeat(128)])("should reuse a safe id (%s)", (id) => {
    expect(resolveRequestId(requestWith({ "x-request-id": id }))).toBe(id);
  });

  it.each(["", "with space", "line\nbreak", "a".repeat(129), "<script>"])(
    "should replace an unsafe id (%j)",
    (id) => {
      expect(resolveRequestId(requestWith({ "x-request-id": id }))).toMatch(UUID);
    },
  );
});
