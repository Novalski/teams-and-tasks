import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type HttpClient, httpClient } from "../../../../test/http.js";
import { type App, createApp } from "../../../app.js";

describe("summary routes", () => {
  let app: App;
  let http: HttpClient;

  beforeEach(() => {
    app = createApp();
    http = httpClient(app);
  });

  afterEach(() => app.close());

  it("should return the Home numbers for the given day", async () => {
    const team = (await http.post("/api/teams", { name: "Frontend", colorHex: "#3366FF" })).json()
      .data;
    await http.post("/api/tasks", { title: "Late", dueDate: "2026-11-29", teamIds: [team.id] });
    await http.post("/api/tasks", { title: "Due today", dueDate: "2026-11-30" });
    const cancelled = (await http.post("/api/tasks", { title: "Dropped" })).json().data;
    await http.patch(`/api/tasks/${cancelled.id}/status`, { status: "cancelled" });

    const response = await http.get("/api/summary?today=2026-11-30");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { teams: 1, tasks: 3, inProgress: 0, cancelled: 1, overdue: 1 },
    });
  });

  it.each([
    ["missing", "/api/summary"],
    ["invalid", "/api/summary?today=30/11/2026"],
  ])("should reject a %s today with 400 VALIDATION_ERROR", async (_case, url) => {
    const response = await http.get(url);

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });
});
