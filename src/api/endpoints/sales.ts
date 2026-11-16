import { apiClient } from '../apiClient';

import type { SalesOrderStats } from '@/types/sales';

/**
 * `GET /sales/sites/:siteId/orders/stats` (backend/src/sales/sales.
 * controller.ts + sales.service.ts, método `getOrderStats`, releído línea
 * por línea en M4). Guard real: `JwtAuthGuard` + `PermissionsGuard`,
 * permiso `sales.read`. Consulta WooCommerce en vivo (sin caché local en
 * ORIVON) para varios rangos de fecha en paralelo -- puede tardar más que
 * `marketing/dashboard`, que lee de una tabla local.
 */
export function getOrderStats(siteId: string): Promise<SalesOrderStats> {
  return apiClient.request<SalesOrderStats>({ path: `sales/sites/${siteId}/orders/stats` });
}
