import { refreshCoordinator } from '@/auth/refreshCoordinator';
import { tokenStore } from '@/auth/tokenStore';

import { createApiClient } from './client';

/**
 * Cliente HTTP singleton para llamadas de negocio autenticadas (Marketing,
 * Mensajes, CRM, Operación -- a partir de M3+). Ya queda cableado en M2 con:
 *  - el access token vigente en memoria (`tokenStore`), nunca de un storage
 *    persistente;
 *  - el mismo mutex de refresh que usa el timer proactivo y la
 *    restauración de sesión (`refreshCoordinator`), así un 401 de
 *    cualquier endpoint de negocio jamás dispara un segundo refresh en
 *    paralelo al que ya esté en curso.
 *
 * `src/auth/authApi.ts` NO usa este cliente (ver comentario en ese
 * archivo) -- solo lo usará el resto de la app a partir de M3+.
 */
export const apiClient = createApiClient({
  getAccessToken: () => tokenStore.getAccessToken(),
  onUnauthorized: async () => {
    const result = await refreshCoordinator.ensureFreshAccessToken();
    return result?.accessToken ?? null;
  },
});
