import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getWhatsAppPendingCount } from '@/api/endpoints/whatsapp';
import { useAuth } from '@/auth/AuthContext';

const STALE_TIME_MS = 30_000;

/** Sección "Requiere atención" de Inicio: conversaciones de WhatsApp
 * pendientes reales (`GET /marketing/whatsapp/pending-count`, global por
 * organización, permiso `marketing.read`). Sin polling (fuera de alcance
 * de M4) -- se actualiza al entrar a la pantalla o al hacer
 * pull-to-refresh. */
export function useHomeAttention() {
  const { hasPermission } = useAuth();
  const canRead = hasPermission('marketing.read');

  const query = useQuery({
    queryKey: ['marketing', 'whatsapp', 'pending-count'] as const,
    queryFn: () => getWhatsAppPendingCount(),
    enabled: canRead,
    staleTime: STALE_TIME_MS,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return false;
      return failureCount < 1;
    },
  });

  return { ...query, canRead };
}
