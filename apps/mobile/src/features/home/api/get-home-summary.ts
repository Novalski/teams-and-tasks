import type { DataEnvelope } from "@teams-and-tasks/contracts";
import { http } from "@/shared/api/http-client";
import type { HomeSummary } from "../types";

/** `today`: data local do aparelho (YYYY-MM-DD); o BFF conta as atrasadas a partir dela. */
export async function getHomeSummary(today: string, signal?: AbortSignal): Promise<HomeSummary> {
  const { data } = await http.get<DataEnvelope<HomeSummary>>("/summary", {
    query: { today },
    signal,
  });
  return data;
}
