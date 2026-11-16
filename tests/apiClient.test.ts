import { ApiError, createApiClient } from '@/api/client';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('createApiClient', () => {
  it('agrega el header Authorization cuando hay token', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: 'https://api.test.orivon.local/',
      getAccessToken: () => 'token-123',
    });

    await client.request({ path: 'organizations' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer token-123');
  });

  it('no agrega Authorization cuando no hay token', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = createApiClient({ baseUrl: 'https://api.test.orivon.local/' });
    await client.request({ path: 'organizations' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('lanza ApiError con el status y el mensaje del backend cuando la respuesta no es ok', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'No autorizado' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = createApiClient({ baseUrl: 'https://api.test.orivon.local/' });

    await expect(client.request({ path: 'auth/me' })).rejects.toMatchObject<Partial<ApiError>>({
      status: 401,
      message: 'No autorizado',
    });
  });

  it('construye la URL con query params', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = createApiClient({ baseUrl: 'https://api.test.orivon.local/' });
    await client.request({ path: 'marketing/campaigns', query: { status: 'active', page: 2 } });

    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.test.orivon.local/marketing/campaigns?status=active&page=2');
  });
});
