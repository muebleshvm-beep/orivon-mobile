import * as authApi from './authApi';
import { secureStorage } from './secureStorage';
import { tokenStore } from './tokenStore';

/** Refresca aproximadamente al 80% de la vida útil del access token,
 * usando el `expires_in` real que entrega el backend en cada login/refresh
 * -- nunca un tiempo hardcodeado. */
const PROACTIVE_REFRESH_RATIO = 0.8;

export interface SessionTokens {
  accessToken: string;
  expiresIn: number;
}

type RefreshFn = typeof authApi.refresh;

/**
 * Único responsable de: (a) que nunca haya más de un `POST /auth/refresh`
 * en vuelo a la vez (mutex), sin importar si lo dispara el timer proactivo
 * o un 401 de cualquier request; (b) programar/limpiar el timer de refresh
 * proactivo; (c) avisar a `AuthContext` cuando la sesión deja de ser
 * válida (refresh token ausente, inválido, expirado o revocado).
 *
 * Recibe sus dependencias por constructor (no importa un singleton de
 * `authApi`/`secureStorage` a ciegas) para poder testear el mutex y el
 * timer con dobles de prueba, sin red ni SecureStore real.
 */
export class RefreshCoordinator {
  private inFlight: Promise<SessionTokens | null> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private sessionExpiredHandler: (() => void) | null = null;

  constructor(
    private readonly deps: {
      refresh: RefreshFn;
      getStoredRefreshToken: () => Promise<string | null>;
      setStoredRefreshToken: (token: string) => Promise<void>;
      clearStoredRefreshToken: () => Promise<void>;
      setAccessToken: (token: string | null) => void;
    } = {
      refresh: authApi.refresh,
      getStoredRefreshToken: () => secureStorage.getRefreshToken(),
      setStoredRefreshToken: (token) => secureStorage.setRefreshToken(token),
      clearStoredRefreshToken: () => secureStorage.deleteRefreshToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
    },
  ) {}

  onSessionExpired(handler: () => void): void {
    this.sessionExpiredHandler = handler;
  }

  /** Mutex real: si ya hay un refresh en curso, todos los llamadores
   * (401 concurrentes, timer, restauración de sesión) reciben la MISMA
   * promesa en vez de disparar un segundo `POST /auth/refresh`. */
  ensureFreshAccessToken(): Promise<SessionTokens | null> {
    if (this.inFlight) {
      return this.inFlight;
    }

    this.inFlight = this.performRefresh().finally(() => {
      this.inFlight = null;
    });

    return this.inFlight;
  }

  private async performRefresh(): Promise<SessionTokens | null> {
    const storedRefreshToken = await this.deps.getStoredRefreshToken();
    if (!storedRefreshToken) {
      this.expireSession();
      return null;
    }

    try {
      const { access_token, refresh_token, expires_in } = await this.deps.refresh(storedRefreshToken);
      await this.deps.setStoredRefreshToken(refresh_token);
      this.deps.setAccessToken(access_token);
      this.scheduleProactiveRefresh(expires_in);
      return { accessToken: access_token, expiresIn: expires_in };
    } catch {
      await this.deps.clearStoredRefreshToken();
      this.deps.setAccessToken(null);
      this.expireSession();
      return null;
    }
  }

  /** Llamado tras un login exitoso: ya tenemos tokens frescos, solo hay
   * que guardarlos y programar el próximo refresh -- sin disparar una
   * llamada de red adicional. */
  adoptFreshSession(refreshToken: string, accessToken: string, expiresIn: number): void {
    this.deps.setAccessToken(accessToken);
    void this.deps.setStoredRefreshToken(refreshToken);
    this.scheduleProactiveRefresh(expiresIn);
  }

  private scheduleProactiveRefresh(expiresIn: number): void {
    this.clearTimer();
    const delayMs = Math.max(0, expiresIn * PROACTIVE_REFRESH_RATIO * 1000);
    this.timer = setTimeout(() => {
      void this.ensureFreshAccessToken();
    }, delayMs);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private expireSession(): void {
    this.clearTimer();
    this.sessionExpiredHandler?.();
  }

  /** Logout u otra limpieza explícita: para el timer y descarta cualquier
   * refresh en curso (su resultado, si llega, ya no importa). */
  stop(): void {
    this.clearTimer();
    this.inFlight = null;
  }
}

export const refreshCoordinator = new RefreshCoordinator();
