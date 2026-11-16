import { PermissionCode } from '@/types/auth';

/**
 * Chequeo de permisos puro, sin estado: opera sobre el array de códigos que
 * ya devolvió `GET /auth/me` (fuente única de verdad). No inventa
 * permisos ni asume nada -- si el backend no lo incluyó, la respuesta es
 * `false`. El backend sigue siendo la autoridad real en cada request;
 * esto es solo para que la UI decida qué mostrar.
 */
export function hasPermission(permissions: string[], permission: PermissionCode): boolean {
  return permissions.includes(permission);
}

export function hasAnyPermission(permissions: string[], required: PermissionCode[]): boolean {
  return required.some((permission) => permissions.includes(permission));
}

export function hasAllPermissions(permissions: string[], required: PermissionCode[]): boolean {
  return required.every((permission) => permissions.includes(permission));
}
