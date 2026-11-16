import { apiClient } from '../apiClient';

import type { MarketingDashboardResponse } from '@/types/marketing';

/**
 * `GET /marketing/dashboard?days=N` (backend/src/marketing/marketing.controller.ts,
 * releído en M3). Guard real: `JwtAuthGuard` + `PermissionsGuard`, permiso
 * `marketing.read`. `organizationId` lo resuelve el backend desde el JWT
 * (`req.user.organizationId`) -- mobile nunca lo manda como parámetro.
 *
 * `days` es opcional: si se omite, el backend aplica su propio default (30,
 * acotado a [1, 365] en `parseDays()`). Mobile deliberadamente NO
 * reimplementa ese clamp -- sería duplicar una regla de negocio que ya
 * vive, y puede cambiar, del lado del servidor.
 *
 * Usa el cliente HTTP singleton (`src/api/apiClient.ts`), que ya inyecta
 * `Authorization: Bearer` desde `tokenStore` y maneja 401 vía el mutex de
 * `refreshCoordinator` -- este módulo no sabe nada de tokens ni de refresh.
 */
export function getMarketingDashboard(days?: number): Promise<MarketingDashboardResponse> {
  return apiClient.request<MarketingDashboardResponse>({
    path: 'marketing/dashboard',
    query: days !== undefined ? { days } : undefined,
  });
}
