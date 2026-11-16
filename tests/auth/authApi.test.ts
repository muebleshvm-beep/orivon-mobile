jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { apiBaseUrl: 'https://api.test.orivon.local/' } } },
}));

import { fetchMe, login, logout, refresh } from '@/auth/authApi';

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('authApi (contrato Mobile de M1.5)', () => {
  it('login envía X-Client-Type: mobile y el body {email, password}', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue(jsonResponse({ access_token: 'a', expires_in: 900, refresh_token: 'r' }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await login('demo@orivon.cl', 'secret');

    expect(result).toEqual({ access_token: 'a', expires_in: 900, refresh_token: 'r' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('auth/login');
    expect(init.headers['X-Client-Type']).toBe('mobile');
    expect(JSON.parse(init.body)).toEqual({ email: 'demo@orivon.cl', password: 'secret' });
  });

  it('refresh envía el refresh_token en el body con header mobile', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue(jsonResponse({ access_token: 'a2', expires_in: 900, refresh_token: 'r2' }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await refresh('old-refresh');

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('auth/refresh');
    expect(init.headers['X-Client-Type']).toBe('mobile');
    expect(JSON.parse(init.body)).toEqual({ refresh_token: 'old-refresh' });
  });

  it('logout envía el refresh_token en el body con header mobile', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ success: true }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await logout('some-refresh');

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('auth/logout');
    expect(init.headers['X-Client-Type']).toBe('mobile');
    expect(JSON.parse(init.body)).toEqual({ refresh_token: 'some-refresh' });
  });

  it('fetchMe agrega Authorization Bearer con el access token recibido', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      jsonResponse({ id: 'u1', email: 'x@x.cl', organizationId: 'o1', roles: [], permissions: [] }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await fetchMe('token-abc');

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('auth/me');
    expect(init.headers.Authorization).toBe('Bearer token-abc');
  });

  it('credenciales inválidas: propaga ApiError con status 401, sin reintentar', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'Usuario no encontrado' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(login('nope@orivon.cl', 'bad')).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refresh token expirado/revocado: propaga ApiError 401 desde /auth/refresh', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'Refresh token inválido' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(refresh('expired-or-revoked')).rejects.toMatchObject({ status: 401 });
  });
});
