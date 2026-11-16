import { createApiClient } from '@/api/client';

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

describe('createApiClient -- manejo de 401 (Fase 8, M2)', () => {
  it('401 con onUnauthorized exitoso: reintenta la request original UNA vez con el token nuevo', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'No autorizado' }, 401))
      .mockResolvedValueOnce(jsonResponse({ ok: true }, 200));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    let currentToken = 'token-expirado';
    const onUnauthorized = jest.fn().mockImplementation(async () => {
      currentToken = 'token-nuevo';
      return currentToken;
    });

    const client = createApiClient({
      baseUrl: 'https://api.test.orivon.local/',
      getAccessToken: () => currentToken,
      onUnauthorized,
    });

    const result = await client.request({ path: 'marketing/campaigns' });

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token-expirado');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo');
  });

  it('401 con onUnauthorized que falla (sesión inválida): propaga el 401 original, sin reintentar', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'No autorizado' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onUnauthorized = jest.fn().mockResolvedValue(null);

    const client = createApiClient({
      baseUrl: 'https://api.test.orivon.local/',
      getAccessToken: () => 'token-expirado',
      onUnauthorized,
    });

    await expect(client.request({ path: 'marketing/campaigns' })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('si el reintento post-refresh TAMBIÉN devuelve 401, no hay un segundo refresh ni loop infinito', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'No autorizado' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onUnauthorized = jest.fn().mockResolvedValue('token-nuevo-pero-tampoco-sirve');

    const client = createApiClient({
      baseUrl: 'https://api.test.orivon.local/',
      getAccessToken: () => 'token-expirado',
      onUnauthorized,
    });

    await expect(client.request({ path: 'marketing/campaigns' })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('401 sin access token previo (request pública) no dispara onUnauthorized', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ message: 'No autorizado' }, 401));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const onUnauthorized = jest.fn();

    const client = createApiClient({
      baseUrl: 'https://api.test.orivon.local/',
      onUnauthorized,
    });

    await expect(client.request({ path: 'auth/login' })).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
