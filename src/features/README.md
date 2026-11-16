# src/features/

Un directorio por dominio (`home`, `marketing`, `messaging`, `crm`,
`operations` — Ventas+Cotizaciones+Despachos, `settings`), espejando la
convención por-feature de `orivon-frontend` (`src/features/<dominio>/{hooks,api,pages,components}`).

Vacíos intencionalmente en M1. Cada dominio se llena a partir de M4 con:

- `api/` — llamadas sobre `src/api/endpoints/<dominio>.ts`
- `hooks/` — `useQuery`/`useMutation` de TanStack Query
- `screens/` — pantallas reales, reemplazando el `PlaceholderScreen` de
  `src/app/(tabs)/*.tsx`
- `components/` — UI específica del dominio (no compartida)
