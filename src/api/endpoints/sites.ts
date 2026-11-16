import { apiClient } from '../apiClient';

import type { WordpressSite } from '@/types/sites';

/**
 * `GET /wordpress/sites` (backend/src/wordpress/wordpress.controller.ts,
 * releído en M4). Guard real: `JwtAuthGuard` + `PermissionsGuard`, permiso
 * `connectors.read`. Devuelve todos los sitios WooCommerce conectados de
 * la organización (`req.user.organizationId`), ordenados por
 * `createdAt desc`.
 */
export function getSites(): Promise<WordpressSite[]> {
  return apiClient.request<WordpressSite[]>({ path: 'wordpress/sites' });
}
