import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ToastProvider } from "@/shared/ui/toast";

/**
 * Sem retentativas, para os testes de erro não esperarem; `gcTime: Infinity` (queries e mutações)
 * não agenda o timer de coleta do cache, que deixaria o processo do Jest aberto.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { gcTime: Number.POSITIVE_INFINITY },
    },
  });
}

/** Provedores que os hooks de tela usam: cache das queries e avisos (toast). */
export function QueryWrapper({ children }: { children: ReactNode }) {
  const client = createTestQueryClient();
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
