/**
 * Modela `GET /marketing/whatsapp/pending-count` (backend/src/marketing/
 * whatsapp-inbox.controller.ts, releído en M4): conteo real de
 * conversaciones OPEN con `unreadCount>0` en todos los canales de WhatsApp
 * de la organización, global (no requiere `channelId`).
 */
export interface WhatsAppPendingCount {
  count: number;
}
