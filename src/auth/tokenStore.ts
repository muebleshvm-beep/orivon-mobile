/**
 * Único punto donde vive el access token: una variable de módulo en
 * memoria. Nunca se persiste (ni SecureStore, ni AsyncStorage, ni disco) --
 * se pierde intencionalmente al cerrar la app, tal como pide M2.
 *
 * Es un módulo aparte (no un useState de React) porque el cliente HTTP
 * (`src/api/apiClient.ts`) necesita leer el token vigente fuera del árbol de
 * componentes (p.ej. desde un hook de TanStack Query). `AuthContext` sigue
 * siendo la fuente de la verdad para la UI (expone el mismo valor vía
 * estado de React); este módulo solo espeja ese valor para el cliente HTTP.
 */
let currentAccessToken: string | null = null;

export const tokenStore = {
  getAccessToken(): string | null {
    return currentAccessToken;
  },
  setAccessToken(token: string | null): void {
    currentAccessToken = token;
  },
};
