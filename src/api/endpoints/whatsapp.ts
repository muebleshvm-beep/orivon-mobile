import { apiClient } from '../apiClient';

import type { WhatsAppPendingCount } from '@/types/whatsapp';

/**
 * `GET /marketing/whatsapp/pending-count` (backend/src/marketing/
 * whatsapp-inbox.controller.ts, releído en M4). Guard real: `JwtAuthGuard`
 * + `PermissionsGuard`, permiso `marketing.read` (mismo permiso que ya
 * protege el resto de lectura de WhatsApp). Global por organización, no
 * requiere `channelId`.
 */
export function getWhatsAppPendingCount(): Promise<WhatsAppPendingCount> {
  return apiClient.request<WhatsAppPendingCount>({ path: 'marketing/whatsapp/pending-count' });
}
