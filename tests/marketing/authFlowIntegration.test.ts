import * as SecureStore from 'expo-secure-store';

// Igual que en marketingApi.test.ts: el `apiClient` singleton real resuelve
// baseUrl vía expo-constants, que fuera del runtime de Expo no está
// poblado en Jest. URL de prueba únicamente, nunca productiva.
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { apiBaseUrl: 'https://api.test.orivon.local/' } } },
}));

jest.mock('@/auth/authApi', () => ({
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  fetchMe: jest.fn(),
}));

import * as authApi from '@/auth/authApi';
import { getMarketingDashboard } from '@/api/endpoints/marketing';
import { refreshCoordinator } from '@/auth/refreshCoordinator';
import { tokenStore } from '@/auth/tokenStore';
import type { MarketingDashboardResponse } from '@/types/marketing';

const mockedAuthApi = authApi as jest.Mocked<typeof authApi>;
const originalFetch = globalThis.fetch;

const SAMPLE_DASHBOARD: MarketingDashboardResponse = {
  periodDays: 30,
  kpiCards: [],
  performanceCards: [],
  lastUpdatedAt: null,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

beforeEach(() => {
  mockedAuthApi.refresh.mockReset();
  jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-refresh-token');
  jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
  jest.spyOn(SecureStore, 'deleteItemAsync').mockResolvedValue();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
  refreshCoordinator.stop();
  tokenStore.setAccessToken(null);
});

/**
 * Primera integración real de infraestructura (Fases 8-10 de M3): login ya
 * ocurrió en otra parte de la app (mockeado aquí fijando el token
 * directamente en `tokenStore`, como haría `AuthContext` tras un login
 * real) -- lo que se prueba es que un endpoint de NEGOCIO real
 * (`GET /marketing/dashboard`) atraviesa correctamente Authorization, 401,
 * el mutex de refresh y el retry, sin que `endpoints/marketing.ts` sepa
 * nada de eso.
 */
describe('Integración real M3: GET /marketing/dashboard a través del auth flow', () => {
  it('access token válido: una sola request, Authorization correcto, datos reales', async () => {
    tokenStore.setAccessToken('access-valido');
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(SAMPLE_DASHBOARD, 200));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await getMarketingDashboard(30);

    expect(result).toEqual(SAMPLE_DASHBOARD);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer access-valido');
    expect(fetchMock.mock.calls[0][0]).toContain('marketing/dashboard');
    expect(fetchMock.mock.calls[0][0]).toContain('days=30');
    expect(mockedAuthApi.refresh).not.toHaveBeenCalled();
  });

  it('access token expirado -> 401 -> refresh (mutex) -> retry -> 200 con el token nuevo', async () => {
    tokenStore.setAccessToken('access-expirado');
    mockedAuthApi.refresh.mockResolvedValue({
      access_token: 'access-nuevo',
      refresh_token: 'refresh-nuevo',
      expires_in: 900,
    });

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'No autorizado' }, 401))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_DASHBOARD, 200));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await getMarketingDashboard();

    expect(result).toEqual(SAMPLE_DASHBOARD);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer access-expirado');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer access-nuevo');
    expect(mockedAuthApi.refresh).toHaveBeenCalledTimes(1);
    expect(mockedAuthApi.refresh).toHaveBeenCalledWith('stored-refresh-token');
    expect(tokenStore.getAccessToken()).toBe('access-nuevo');
  });

  it('tres requests de negocio concurrentes con 401: UN SOLO refresh real, las tres terminan bien', async () => {
    tokenStore.setAccessToken('access-expirado');

    let resolveRefresh: (value: { access_token: string; refresh_token: string; expires_in: number }) => void;
    const refreshPromise = new Promise<{ access_token: string; refresh_token: string; expires_in: number }>((resolve) => {
      resolveRefresh = resolve;
    });
    mockedAuthApi.refresh.mockReturnValue(refreshPromise);

    // Cada llamada de negocio ve 401 con el token viejo, luego 200 con el
    // nuevo -- 3 llamadas -> 6 fetch en total, pero solo 1 refresh real.
    const fetchMock = jest.fn().mockImplementation((url: string, init: RequestInit) => {
      const headers = init.headers as Record<string, string>;
      if (headers.Authorization === 'Bearer access-expirado') {
        return Promise.resolve(jsonResponse({ message: 'No autorizado' }, 401));
      }
      return Promise.resolve(jsonResponse(SAMPLE_DASHBOARD, 200));
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const callA = getMarketingDashboard();
    const callB = getMarketingDashboard();
    const callC = getMarketingDashboard();

    // Deja correr la cola de microtasks (fetch -> onUnauthorized ->
    // getStoredRefreshToken -> refresh) hasta que las tres llamadas ya
    // estén esperando el mismo refresh en curso. `setImmediate` vacía
    // todas las microtasks pendientes en ese punto, a diferencia de un
    // número fijo de `await Promise.resolve()` que depende de cuántos
    // saltos internos tenga la cadena real.
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    expect(mockedAuthApi.refresh).toHaveBeenCalledTimes(1);

    resolveRefresh!({ access_token: 'access-nuevo', refresh_token: 'refresh-nuevo', expires_in: 900 });

    const [resultA, resultB, resultC] = await Promise.all([callA, callB, callC]);

    expect(resultA).toEqual(SAMPLE_DASHBOARD);
    expect(resultB).toEqual(SAMPLE_DASHBOARD);
    expect(resultC).toEqual(SAMPLE_DASHBOARD);
    expect(mockedAuthApi.refresh).toHaveBeenCalledTimes(1);
  });

  it('refresh falla (token revocado/expirado): la request de negocio termina en el 401 original, sin loop, y la sesión queda limpia', async () => {
    tokenStore.setAccessToken('access-expirado');
    mockedAuthApi.refresh.mockRejectedValue(new Error('Refresh token inválido'));

    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'No autorizado' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(getMarketingDashboard()).rejects.toMatchObject({ status: 401 });

    // Un solo intento de fetch de negocio (el 401 original) -- el cliente
    // HTTP no reintenta porque `onUnauthorized` devolvió null (sesión
    // inválida), y no hay un segundo ciclo de refresh.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mockedAuthApi.refresh).toHaveBeenCalledTimes(1);
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });

  it('ningún log de la app imprime el access token, el refresh token ni el header Authorization', async () => {
    const secrets = ['access-expirado', 'access-nuevo', 'stored-refresh-token', 'refresh-nuevo'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    tokenStore.setAccessToken('access-expirado');
    mockedAuthApi.refresh.mockResolvedValue({
      access_token: 'access-nuevo',
      refresh_token: 'refresh-nuevo',
      expires_in: 900,
    });
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'No autorizado' }, 401))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_DASHBOARD, 200));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await getMarketingDashboard();

    const allLoggedArgs = [...logSpy.mock.calls, ...warnSpy.mock.calls, ...errorSpy.mock.calls]
      .flat()
      .map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg)));

    for (const secret of secrets) {
      for (const logged of allLoggedArgs) {
        expect(logged).not.toContain(secret);
      }
    }
  });
});
