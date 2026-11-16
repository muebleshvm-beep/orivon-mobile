/**
 * Espeja la forma real de `GET /auth/me` en el backend ORIVON (auditoría
 * Fase 0, §3). Sin campos inventados: si el backend no lo expone, no está
 * aquí.
 */
export interface AuthUser {
  id: string;
  email: string;
  organizationId: string;
  roles: string[];
  permissions: string[];
}

/**
 * Códigos de permiso reales confirmados por la auditoría (no exhaustivo,
 * ampliar solo con permisos verificados en el backend).
 *
 * `connectors.read` agregado en M4: protege `GET /wordpress/sites`
 * (`backend/src/wordpress/wordpress.controller.ts`, releído en esta fase),
 * necesario para resolver el sitio WooCommerce antes de pedir estadísticas
 * de ventas reales para Inicio.
 */
export type PermissionCode =
  | 'marketing.read'
  | 'marketing.publish'
  | 'clients.read'
  | 'clients.create'
  | 'sales.read'
  | 'sales.update'
  | 'quotations.read'
  | 'despachos.read'
  | 'despachos.manage'
  | 'organizations.read'
  | 'users.read'
  | 'connectors.read';
