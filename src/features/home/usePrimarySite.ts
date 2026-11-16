import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getSites } from '@/api/endpoints/sites';
import { useAuth } from '@/auth/AuthContext';
import type { WordpressSite } from '@/types/sites';

const STALE_TIME_MS = 5 * 60_000;

/**
 * Resuelve el sitio WooCommerce "principal" para Inicio con el mismo
 * criterio de fallback que ya usa el frontend web cuando no hay selección
 * explícita (`frontend/src/features/sales/pages/SalesPage.tsx`:
 * `sites.find(...) ?? sites[0]`, releído en M4) -- Inicio no tiene
 * selector de sitio todavía, así que toma directamente el primero.
 *
 * Decisión de alcance de M4, documentada a propósito: en una organización
 * con más de un sitio conectado, esto puede no ser el sitio que el usuario
 * esperaría. Aceptable para el KPI compacto de Inicio; Ventas completo
 * (fuera de M4) necesitará un selector real.
 */
export function usePrimarySite() {
  const { hasPermission } = useAuth();
  const canRead = hasPermission('connectors.read');

  const query = useQuery({
    queryKey: ['wordpress', 'sites'] as const,
    queryFn: () => getSites(),
    enabled: canRead,
    staleTime: STALE_TIME_MS,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return false;
      return failureCount < 1;
    },
    select: (sites): WordpressSite | null => sites[0] ?? null,
  });

  return { ...query, canRead };
}
