import { createApiClient } from '@/api/client';
import { AuthUser } from '@/types/auth';

/**
 * Llamadas crudas a los endpoints de autenticación del backend ORIVON,
 * adaptados en M1.5 para clientes nativos. Deliberadamente NO usan el
 * cliente singleton de `src/api/apiClient.ts` (que sí maneja 401 vía el
 * coordinador de refresh) para evitar un ciclo de imports: el coordinador
 * de refresh (`refreshCoordinator.ts`) depende de este módulo para poder
 * refrescar, así que este módulo no puede depender de él ni del cliente que
 * el coordinador alimenta.
 *
 * Header `X-Client-Type: mobile`: única señal que el backend usa para
 * decidir la FORMA de transporte del refresh token (JSON en vez de
 * cookie). Nunca se usa aquí para nada relacionado a permisos/roles -- eso
 * lo sigue decidiendo el backend exclusivamente a partir del JWT.
 */
const MOBILE_HEADERS = { 'X-Client-Type': 'mobile' } as const;

export interface TokenPair {
  access_token: string;
  expires_in: number;
  refresh_token: string;
}

const anonymousClient = createApiClient();

export async function login(email: string, password: string): Promise<TokenPair> {
  return anonymousClient.request<TokenPair>({
    method: 'POST',
    path: 'auth/login',
    headers: MOBILE_HEADERS,
    body: { email, password },
  });
}

export async function refresh(refreshToken: string): Promise<TokenPair> {
  return anonymousClient.request<TokenPair>({
    method: 'POST',
    path: 'auth/refresh',
    headers: MOBILE_HEADERS,
    body: { refresh_token: refreshToken },
  });
}

export async function logout(refreshToken: string): Promise<void> {
  await anonymousClient.request<{ success: boolean }>({
    method: 'POST',
    path: 'auth/logout',
    headers: MOBILE_HEADERS,
    body: { refresh_token: refreshToken },
  });
}

export async function fetchMe(accessToken: string): Promise<AuthUser> {
  const client = createApiClient({ getAccessToken: () => accessToken });
  return client.request<AuthUser>({ path: 'auth/me' });
}
