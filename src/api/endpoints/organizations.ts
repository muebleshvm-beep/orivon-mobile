import { apiClient } from '../apiClient';

import type { Organization } from '@/types/organizations';

/**
 * `GET /organizations/:id` (backend/src/organizations/organizations.
 * controller.ts, releído en M4). Guard real: `JwtAuthGuard` +
 * `PermissionsGuard`, permiso `organizations.read`. El backend además
 * verifica que `id === req.user.organizationId` (nunca deja leer otra
 * organización) -- mobile solo puede pedir la propia de todos modos.
 */
export function getOrganization(id: string): Promise<Organization> {
  return apiClient.request<Organization>({ path: `organizations/${id}` });
}
