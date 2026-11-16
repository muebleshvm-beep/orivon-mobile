import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { AuthUser, PermissionCode } from '@/types/auth';

import * as authApi from './authApi';
import { hasAllPermissions, hasAnyPermission, hasPermission } from './permissions';
import { refreshCoordinator } from './refreshCoordinator';
import { secureStorage } from './secureStorage';
import { tokenStore } from './tokenStore';

export interface AuthContextValue {
  user: AuthUser | null;
  /** Espejo de `user.permissions` (o `[]` sin sesión) para no obligar a
   * cada consumidor a null-check `user` antes de leer permisos. */
  permissions: string[];
  isAuthenticated: boolean;
  /** true mientras se restaura la sesión al abrir la app. La UI debe
   * esperar a que sea `false` antes de decidir login vs. área autenticada
   * -- ver `src/app/_layout.tsx`. */
  isLoading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  /** Fuerza un refresh (comparte el mismo mutex que el timer proactivo y
   * los 401). Devuelve `false` si la sesión ya no es válida. */
  refreshSession(): Promise<boolean>;
  hasPermission(permission: PermissionCode): boolean;
  hasAnyPermission(permissions: PermissionCode[]): boolean;
  hasAllPermissions(permissions: PermissionCode[]): boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const mountedRef = useRef(true);
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearSessionState = useCallback(() => {
    if (!mountedRef.current) return;
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    refreshCoordinator.onSessionExpired(clearSessionState);
  }, [clearSessionState]);

  // Restauración de sesión al abrir la app: un solo intento de refresh (vía
  // el mismo mutex de siempre), nunca deja `isLoading` en true para
  // siempre sin importar el resultado.
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const session = await refreshCoordinator.ensureFreshAccessToken();
      if (cancelled || !mountedRef.current) return;

      if (!session) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      try {
        const profile = await authApi.fetchMe(session.accessToken);
        if (cancelled || !mountedRef.current) return;
        setUser(profile);
        setIsAuthenticated(true);
      } catch {
        if (cancelled || !mountedRef.current) return;
        clearSessionState();
      } finally {
        if (!cancelled && mountedRef.current) setIsLoading(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corre una sola vez al montar, a propósito.
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { access_token, refresh_token, expires_in } = await authApi.login(email, password);
      refreshCoordinator.adoptFreshSession(refresh_token, access_token, expires_in);

      try {
        const profile = await authApi.fetchMe(access_token);
        if (!mountedRef.current) return;
        setUser(profile);
        setIsAuthenticated(true);
      } catch (err) {
        // Login válido pero /auth/me falló: no dejamos una sesión "a
        // medias" -- se trata como sesión inválida y se propaga el error.
        clearSessionState();
        throw err;
      }
    },
    [clearSessionState],
  );

  const logout = useCallback(async () => {
    const storedRefreshToken = await secureStorage.getRefreshToken();
    if (storedRefreshToken) {
      try {
        await authApi.logout(storedRefreshToken);
      } catch {
        // Sin red o backend caído: igual limpiamos la sesión local -- nunca
        // dejar al usuario atrapado en una sesión local inválida.
      }
    }

    refreshCoordinator.stop();
    tokenStore.setAccessToken(null);
    await secureStorage.deleteRefreshToken();
    clearSessionState();
  }, [clearSessionState]);

  const refreshSession = useCallback(async () => {
    const session = await refreshCoordinator.ensureFreshAccessToken();
    return session !== null;
  }, []);

  const permissions = useMemo(() => user?.permissions ?? [], [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      isAuthenticated,
      isLoading,
      login,
      logout,
      refreshSession,
      hasPermission: (permission) => hasPermission(permissions, permission),
      hasAnyPermission: (required) => hasAnyPermission(permissions, required),
      hasAllPermissions: (required) => hasAllPermissions(permissions, required),
    }),
    [user, permissions, isAuthenticated, isLoading, login, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  }
  return ctx;
}
