import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient global. Sin queries reales registradas todavía en M1 — cada
 * dominio (marketing, mensajes, crm, operación) agregará sus hooks en
 * `src/features/<dominio>` a partir de M4+.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});
