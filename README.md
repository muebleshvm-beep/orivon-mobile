# ORIVON Mobile

Cliente móvil oficial de ORIVON (Expo + React Native + TypeScript). Consume el
backend NestJS existente — no crea backend, base de datos ni autenticación
propios. Ver la auditoría Fase 0 para el detalle de qué APIs se reutilizan y
qué falta.

**Estado: M1 — scaffold y navegación placeholder.** Sin login real, sin datos
reales, sin conexión a producción. Ver `docs` de la Fase 0 para el plan
completo (M0–M11).

## Estructura

Expo Router detecta automáticamente `src/app/` como raíz de rutas (convención
"src app dir", disponible desde SDK ~50) — por eso `app/` no vive en la raíz
del proyecto como en la propuesta inicial de la Fase 0. El resto de `src/`
sigue esa misma propuesta sin cambios (`api`, `auth`, `components`, `features`,
`hooks`, `theme`, `types`, `utils`).

```
mobile/
├── src/
│   ├── app/                  # rutas (Expo Router)
│   │   ├── (auth)/login.tsx
│   │   ├── (tabs)/{index,marketing,mensajes,crm,operacion,mas}.tsx
│   │   └── _layout.tsx
│   ├── api/{client.ts, queryClient.ts, endpoints/}
│   ├── auth/{AuthContext.tsx, secureStorage.ts}
│   ├── components/          # ThemedText, ThemedView, PlaceholderScreen
│   ├── features/            # vacío en M1, ver src/features/README.md
│   ├── hooks/
│   ├── theme/
│   ├── types/
│   └── utils/
├── assets/
├── tests/
├── app.config.ts
└── jest.config.js
```

Otra diferencia respecto a la propuesta: el tab bar usa `Tabs` estándar de
`expo-router` en vez de `expo-router/unstable-native-tabs` (que trae el
template por defecto de Expo SDK 57) — evitamos apoyar el scaffold base en
una API marcada explícitamente "unstable".

## Variables de entorno

`API_BASE_URL` nunca está hardcodeada en el código — se resuelve en
`app.config.ts` vía `EXPO_PUBLIC_API_BASE_URL` + `APP_ENV`:

| Entorno | `APP_ENV` | `EXPO_PUBLIC_API_BASE_URL` |
|---|---|---|
| development | `development` (default) | opcional — cae a `http://localhost:3000/api` |
| staging | `staging` | **obligatoria**, sin default |
| production | `production` | **obligatoria**, sin default |

Si falta en staging/production, `src/api/client.ts` lanza un error explícito
en vez de apuntar silenciosamente a otro entorno.

```bash
APP_ENV=staging EXPO_PUBLIC_API_BASE_URL=https://staging.api.orivon.example/api npm start
```

## Scripts

- `npm start` / `npm run web` — Expo Dev Server. Este proyecto se desarrolló
  en un servidor Linux headless sin emulador Android/iOS disponible; ambos
  scripts existen y son correctos, pero solo se verificaron end-to-end en
  `--web`.
- `npm run android` / `npm run ios` — requieren un emulador o dispositivo
  físico conectado. No verificados en esta fase por falta de entorno; no hay
  ninguna razón de código para que fallen.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run test` — Jest (`jest-expo` + Testing Library).
- `npm run build` — `eas build`. Requiere `eas login` y un proyecto EAS
  inicializado (`eas init`), ninguno de los dos configurado todavía — fuera
  de alcance de M1 (no se hace deploy en esta fase).

## Auth (scaffold, sin login real)

`src/auth/AuthContext.tsx` y `src/auth/secureStorage.ts` solo dejan la
interfaz lista. `login()`/`logout()` lanzan un error explícito si se llaman —
la implementación real depende de que el backend entregue el refresh token
fuera de una cookie httpOnly (ver auditoría Fase 0, §14, ítem M1.5).
