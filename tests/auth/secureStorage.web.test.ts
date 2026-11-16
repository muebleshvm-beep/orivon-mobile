import { Platform } from 'react-native';

/**
 * Cubre el hallazgo real de Marcha Blanca 1 (PWA): `expo-secure-store` no
 * tiene implementación en web (`ExpoSecureStore.web.js` exporta `{}`), así
 * que `secureStorage` debe caer a `localStorage` cuando `Platform.OS ===
 * 'web'`, sin lanzar y sin tocar el módulo nativo de SecureStore.
 *
 * `jest.resetModules()` es necesario porque `secureStorage.ts` decide la
 * implementación (nativa vs. web) una sola vez al importarse -- hay que
 * fijar `Platform.OS = 'web'` ANTES del `require()` de cada test. Se
 * mockea solo `Platform.OS` (no todo el módulo `react-native`, que arrastra
 * módulos nativos como `FlatList`/`DevMenu` y rompe bajo jest-expo).
 */
describe('secureStorage en plataforma web', () => {
  const KEY = 'orivon.auth.refreshToken';
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.resetModules();
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    (globalThis as { localStorage?: Storage }).localStorage = (() => {
      let store: Record<string, string> = {};
      return {
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
        clear: () => {
          store = {};
        },
        key: () => null,
        length: 0,
      } as unknown as Storage;
    })();
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it('setRefreshToken/getRefreshToken usan localStorage, nunca expo-secure-store', async () => {
    const secureStoreSpy = jest.spyOn(jest.requireActual('expo-secure-store'), 'setItemAsync');
    const { secureStorage } = require('@/auth/secureStorage');

    await secureStorage.setRefreshToken('web-token-123');
    const value = await secureStorage.getRefreshToken();

    expect(value).toBe('web-token-123');
    expect(globalThis.localStorage.getItem(KEY)).toBe('web-token-123');
    expect(secureStoreSpy).not.toHaveBeenCalled();
  });

  it('deleteRefreshToken elimina la key de localStorage', async () => {
    const { secureStorage } = require('@/auth/secureStorage');

    await secureStorage.setRefreshToken('to-delete');
    await secureStorage.deleteRefreshToken();

    expect(await secureStorage.getRefreshToken()).toBeNull();
  });

  it('getRefreshToken devuelve null si nunca se guardó nada', async () => {
    const { secureStorage } = require('@/auth/secureStorage');

    expect(await secureStorage.getRefreshToken()).toBeNull();
  });
});
