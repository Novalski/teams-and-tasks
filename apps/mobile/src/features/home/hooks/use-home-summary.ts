import { useQuery } from "@tanstack/react-query";
import { toIsoDate } from "@/shared/lib/date";
import { getHomeSummary } from "../api/get-home-summary";
import { homeQueryKeys } from "../query-keys";

/** `today` vai na chave: se o app ficar aberto e o dia virar, o resumo é buscado de novo. */
export function useHomeSummary(today: string = toIsoDate(new Date())) {
  return useQuery({
    queryKey: homeQueryKeys.summary(today),
    queryFn: ({ signal }) => getHomeSummary(today, signal),
  });
}
