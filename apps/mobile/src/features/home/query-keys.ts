export const homeQueryKeys = {
  all: ["home"] as const,
  summary: (today: string) => [...homeQueryKeys.all, "summary", today] as const,
};
