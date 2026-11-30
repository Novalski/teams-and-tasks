import { QUERY_ROOTS } from "@/shared/api/query-roots";

export const homeQueryKeys = {
  all: [QUERY_ROOTS.home] as const,
  summary: (today: string) => [...homeQueryKeys.all, "summary", today] as const,
};
