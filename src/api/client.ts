import Constants from 'expo-constants';

/**
 * Base URL del backend ORIVON, inyectada por entorno vía `app.config.ts`
 * (nunca hardcodeada aquí). Ver `mobile/README.md` para cómo configurar
 * development/staging/production.
 */
export function getApiBaseUrl(): string {
  const fromExtra = Constants.expoConfig?.extra?.apiBaseUrl;
  if (typeof fromExtra === 'string' && fromExtra.length > 0) {
    return fromExtra;
  }
  throw new Error(
    'API_BASE_URL no configurada. Define EXPO_PUBLIC_API_BASE_URL (o el .env del perfil ' +
      'correspondiente) antes de ejecutar la app — ver mobile/README.md.',
  );
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type TokenProvider = () => string | null | Promise<string | null>;

export interface ApiClientOptions {
  baseUrl?: string;
  getAccessToken?: TokenProvider;
  /**
   * Se invoca cuando una request autenticada (con Authorization: Bearer)
   * responde 401. Debe devolver un access token nuevo, o `null` si la
   * sesión no pudo renovarse (en ese caso el 401 original se propaga tal
   * cual). El cliente reintenta la request original UNA sola vez con el
   * token nuevo -- nunca en loop, sin importar cuántos 401 devuelva el
   * reintento. Pensado para conectarse a un único coordinador de refresh
   * (mutex) del lado de `src/auth/`, no para reintentar por su cuenta.
   */
  onUnauthorized?: () => Promise<string | null>;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** Headers explícitos del llamador (ej. `X-Client-Type: mobile`). Se
   * combinan con los headers por defecto; nunca pisan `Authorization`, que
   * siempre decide el propio cliente a partir de `getAccessToken`. */
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function buildUrl(baseUrl: string, path: string, query?: RequestOptions['query']): string {
  const url = new URL(path.replace(/^\//, ''), baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/**
 * Cliente HTTP mínimo, agnóstico de la forma de cada endpoint. Pensado para
 * ser envuelto por hooks de TanStack Query (ver `src/api/endpoints/`) o por
 * `src/auth/authApi.ts`, no para llamarse directo desde pantallas.
 */
export function createApiClient(options: ApiClientOptions = {}) {
  // Perezoso a propósito: `createApiClient()` puede instanciarse a nivel de
  // módulo (ver `src/auth/authApi.ts`, `src/api/apiClient.ts`) antes de que
  // `API_BASE_URL` esté resuelta (tests, Metro todavía cargando config) --
  // el error solo debe aparecer si de verdad se llega a hacer una request.
  function resolveBaseUrl(): string {
    return options.baseUrl ?? getApiBaseUrl();
  }

  async function performRequest<T>(opts: RequestOptions, token: string | null): Promise<Response> {
    const baseUrl = resolveBaseUrl();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...opts.headers,
    };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(buildUrl(baseUrl, opts.path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  }

  async function parseResponse<T>(response: Response): Promise<T> {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await response.json().catch(() => null) : await response.text();

    if (!response.ok) {
      const message =
        (isJson && payload && typeof payload === 'object' && 'message' in payload
          ? String((payload as { message: unknown }).message)
          : undefined) ?? `Solicitud fallida (${response.status})`;
      throw new ApiError(message, response.status, payload);
    }

    return payload as T;
  }

  async function request<T>(opts: RequestOptions, _isRetry = false): Promise<T> {
    const token = await options.getAccessToken?.();
    const response = await performRequest<T>(opts, token ?? null);

    if (response.status === 401 && token && options.onUnauthorized && !_isRetry) {
      const newToken = await options.onUnauthorized();
      if (newToken) {
        const retryResponse = await performRequest<T>(opts, newToken);
        return parseResponse<T>(retryResponse);
      }
    }

    return parseResponse<T>(response);
  }

  return {
    request,
    get baseUrl() {
      return resolveBaseUrl();
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
