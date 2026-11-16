import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getMarketingDashboard } from '@/api/endpoints/marketing';
import { useAuth } from '@/auth/AuthContext';

/**
 * Agregados de negocio (KPIs por proveedor) -- no necesitan refetch más
 * agresivo que esto en M3. Sin polling (fuera de alcance, ver Fase 12 del
 * pedido de M3).
 */
const STALE_TIME_MS = 60_000;

/**
 * Primera integración real de infraestructura Mobile↔ORIVON (M3).
 *
 * El permiso (`marketing.read`, confirmado en el guard real del backend)
 * se verifica ANTES de disparar la request: si el usuario no lo tiene, la
 * query ni siquiera se ejecuta (`enabled: false`) -- esto es solo UX, el
 * backend sigue siendo la autoridad real vía su propio `PermissionsGuard`.
 *
 * `retry` es explícito: nunca reintenta 401/403 (son errores de
 * autenticación/autorización, no transitorios -- el 401 ya lo maneja por
 * su cuenta el cliente HTTP con el mutex de refresh antes de que la
 * promesa llegue siquiera a rechazarse aquí; si de todos modos llega
 * rechazada, es porque el refresh ya falló y la sesión terminó, así que
 * reintentar no cambiaría nada). Para cualquier otro error (red, 5xx) sí
 * permite un reintento -- nunca en loop.
 */
export function useMarketingDashboard(days?: number) {
  const { hasPermission } = useAuth();
  const canRead = hasPermission('marketing.read');

  const query = useQuery({
    queryKey: ['marketing', 'dashboard', days ?? 'default'] as const,
    queryFn: () => getMarketingDashboard(days),
    enabled: canRead,
    staleTime: STALE_TIME_MS,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
  });

  return { ...query, canRead };
}
