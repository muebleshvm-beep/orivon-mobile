# src/api/endpoints/

Convención para M4 en adelante: un archivo por dominio de negocio, alineado
con la tabla de endpoints reutilizables de la auditoría Fase 0 (`marketing.ts`,
`messaging.ts`, `crm.ts`, `sales.ts`, `despachos.ts`, `quotations.ts`,
`auth.ts`, `organizations.ts`).

Cada archivo debe:

- construir sus llamadas sobre `createApiClient` (`src/api/client.ts`), nunca
  con `fetch` directo;
- exponer funciones puras (`getConversations(channelId)`, no hooks) que los
  hooks de `src/features/<dominio>` envuelvan con `useQuery`/`useMutation`.

Vacío intencionalmente en M1 — no se conecta ningún endpoint real todavía.
