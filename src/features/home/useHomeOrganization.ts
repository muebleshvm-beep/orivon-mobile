import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getOrganization } from '@/api/endpoints/organizations';
import { useAuth } from '@/auth/AuthContext';

const STALE_TIME_MS = 5 * 60_000;

/** Nombre real de la organización para el saludo de Inicio (`GET
 * /organizations/:id`, permiso `organizations.read`). Cambia poco, de ahí
 * el `staleTime` largo -- no tiene sentido refetchear esto tan seguido
 * como Ventas o Marketing. */
export function useHomeOrganization() {
  const { user, hasPermission } = useAuth();
  const canRead = hasPermission('organizations.read') && Boolean(user);

  const query = useQuery({
    queryKey: ['organizations', user?.organizationId ?? 'none'] as const,
    queryFn: () => getOrganization(user!.organizationId),
    enabled: canRead,
    staleTime: STALE_TIME_MS,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return false;
      return failureCount < 1;
    },
  });

  return { ...query, canRead };
}
