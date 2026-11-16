import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Única abstracción de almacenamiento persistente de auth. Guarda
 * EXCLUSIVAMENTE el refresh token -- el access token nunca debe tocar
 * disco (Keychain/Keystore incluido), solo vive en memoria (ver
 * `src/auth/tokenStore.ts`). Por eso este módulo, a propósito, no expone
 * ningún método relacionado a access token: si existiera la posibilidad de
 * llamarlo, alguien terminaría usándolo.
 *
 * Ninguna otra parte de la app debe importar `expo-secure-store`
 * directamente (ver Fase 15 del informe M2, búsqueda de fugas).
 *
 * --- Hallazgo real de Marcha Blanca 1 (PWA) ---
 * `expo-secure-store` NO tiene implementación en web: el módulo nativo
 * (`ExpoSecureStore.web.js`) exporta un objeto vacío `{}`
 * (`node_modules/expo-secure-store/build/ExpoSecureStore.web.js`), así que
 * `getItemAsync`/`setItemAsync`/`deleteItemAsync` llaman a un método que no
 * existe y lanzan `TypeError` en runtime web. No hay ningún shim oficial
 * de Expo para esto (confirmado leyendo el paquete: no existe un
 * `SecureStore.web.ts` con lógica real). Sin este fallback, el login en la
 * PWA fallaría al intentar persistir el refresh token.
 *
 * Fallback elegido para `Platform.OS === 'web'`: `window.localStorage`.
 * Es una garantía de seguridad DISTINTA y MENOR que Keychain/Keystore en
 * nativo -- `localStorage` es legible por cualquier script que corra en el
 * mismo origen (ej. una dependencia de terceros comprometida vía XSS),
 * mientras que SecureStore usa almacenamiento cifrado a nivel de SO. Es el
 * mismo nivel de exposición que ya acepta cualquier SPA que guarda un
 * token fuera de una cookie httpOnly -- no es una invención insegura nueva,
 * es el único almacenamiento persistente real disponible en un navegador
 * para código de aplicación. Se documenta acá en vez de ocultarlo.
 */
const REFRESH_TOKEN_KEY = 'orivon.auth.refreshToken';

export interface SecureStorage {
  getRefreshToken(): Promise<string | null>;
  setRefreshToken(token: string): Promise<void>;
  deleteRefreshToken(): Promise<void>;
}

const nativeSecureStorage: SecureStorage = {
  async getRefreshToken() {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async setRefreshToken(token: string) {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  },
  async deleteRefreshToken() {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

const webLocalStorage: SecureStorage = {
  async getRefreshToken() {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  async setRefreshToken(token: string) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },
  async deleteRefreshToken() {
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const secureStorage: SecureStorage = Platform.OS === 'web' ? webLocalStorage : nativeSecureStorage;
