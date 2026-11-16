import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getOrderStats } from '@/api/endpoints/sales';
import { useAuth } from '@/auth/AuthContext';

import { usePrimarySite } from './usePrimarySite';

const STALE_TIME_MS = 60_000;

/**
 * KPI de Ventas de Inicio (`GET /sales/sites/:siteId/orders/stats`,
 * permiso `sales.read`). Depende de `usePrimarySite` para resolver
 * `siteId` -- consulta real a WooCommerce en vivo, sin caché local en
 * ORIVON (más lenta que Marketing, que lee de una tabla propia).
 */
export function useHomeSales() {
  const { hasPermission } = useAuth();
  const site = usePrimarySite();
  const canRead = hasPermission('sales.read') && site.canRead;
  const siteId = site.data?.id;

  const query = useQuery({
    queryKey: ['sales', 'orders-stats', siteId ?? 'none'] as const,
    queryFn: () => getOrderStats(siteId as string),
    enabled: canRead && Boolean(siteId),
    staleTime: STALE_TIME_MS,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return false;
      return failureCount < 1;
    },
  });

  // Mientras el sitio primario todavía se está resolviendo, Ventas
  // también debe verse "cargando" -- es una dependencia real entre
  // queries, no un estado inventado. Una vez resuelto el sitio (con o sin
  // resultado), el loading pasa a depender solo de la query de stats.
  const isLoading = canRead && (site.isLoading || (Boolean(siteId) && query.isLoading));
  const siteResolved = !site.isLoading && !site.isError;

  return {
    ...query,
    isLoading,
    canRead,
    /** `true` solo cuando ya sabemos con certeza que la organización no
     * tiene ningún sitio WooCommerce conectado (útil para distinguir
     * "sin datos" de "cargando"/"error"). */
    hasNoSite: canRead && siteResolved && !siteId,
    refetch: () => {
      void site.refetch();
      return query.refetch();
    },
  };
}
