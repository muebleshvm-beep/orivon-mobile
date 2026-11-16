// `apiClient` (singleton real, sin override de baseUrl) resuelve la URL vía
// `expo-constants` -- fuera del runtime de Expo (Jest) `Constants.expoConfig`
// no está poblado, así que se mockea acá con una URL de PRUEBA, nunca una
// productiva. No reemplaza el mecanismo real (`app.config.ts` sigue intacto).
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { apiBaseUrl: 'https://api.test.orivon.local/' } } },
}));

import { tokenStore } from '@/auth/tokenStore';
import { getMarketingDashboard } from '@/api/endpoints/marketing';
import type { MarketingDashboardResponse } from '@/types/marketing';

const originalFetch = globalThis.fetch;

const SAMPLE: MarketingDashboardResponse = {
  periodDays: 30,
  kpiCards: [],
  performanceCards: [],
  lastUpdatedAt: null,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

beforeEach(() => {
  tokenStore.setAccessToken('token-valido');
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  tokenStore.setAccessToken(null);
  jest.restoreAllMocks();
});

describe('getMarketingDashboard (src/api/endpoints/marketing.ts)', () => {
  it('llama a GET marketing/dashboard sin ?days cuando no se pasa parámetro (deja que el backend aplique su propio default)', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(SAMPLE));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await getMarketingDashboard();

    const requestedUrl = fetchMock.mock.calls[0][0] as string;
    expect(requestedUrl).toContain('marketing/dashboard');
    expect(requestedUrl).not.toContain('days=');
  });

  it('llama con ?days=N cuando se pasa el parámetro', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(SAMPLE));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await getMarketingDashboard(7);

    const requestedUrl = fetchMock.mock.calls[0][0] as string;
    expect(requestedUrl).toContain('days=7');
  });

  it('devuelve el body real deserializado tal cual, sin transformar campos', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(SAMPLE));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await getMarketingDashboard(30);

    expect(result).toEqual(SAMPLE);
  });

  it('propaga un error del backend (403 sin permiso) como ApiError con el status real', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'Forbidden' }, 403));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(getMarketingDashboard()).rejects.toMatchObject({ status: 403 });
  });
});
