import { hasAllPermissions, hasAnyPermission, hasPermission } from '@/auth/permissions';

describe('permissions (derivadas de la respuesta real de /auth/me, sin inventar nada)', () => {
  const perms = ['marketing.read', 'clients.read'];

  it('hasPermission', () => {
    expect(hasPermission(perms, 'marketing.read')).toBe(true);
    expect(hasPermission(perms, 'sales.read')).toBe(false);
  });

  it('hasAnyPermission', () => {
    expect(hasAnyPermission(perms, ['sales.read', 'clients.read'])).toBe(true);
    expect(hasAnyPermission(perms, ['sales.read', 'despachos.read'])).toBe(false);
  });

  it('hasAllPermissions', () => {
    expect(hasAllPermissions(perms, ['marketing.read', 'clients.read'])).toBe(true);
    expect(hasAllPermissions(perms, ['marketing.read', 'sales.read'])).toBe(false);
  });

  it('sin permisos, todo es false (nunca hardcodea acceso admin)', () => {
    expect(hasPermission([], 'marketing.read')).toBe(false);
    expect(hasAnyPermission([], ['marketing.read'])).toBe(false);
    expect(hasAllPermissions([], [])).toBe(true);
  });
});
