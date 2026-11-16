import type { ExpoConfig } from 'expo/config';

/**
 * API_BASE_URL nunca se hardcodea acá. Se resuelve por entorno en este
 * orden: EXPO_PUBLIC_API_BASE_URL (inyectada en build/start) → default de
 * `development` para que `expo start` local funcione sin configuración
 * extra. `staging`/`production` DEBEN definir la variable explícitamente
 * (falla en runtime si no está, ver src/api/client.ts) — no hay URL de
 * producción escrita en el repo. Ver README.md para el detalle por perfil.
 */
const APP_ENV = process.env.APP_ENV ?? 'development';

const DEFAULT_API_BASE_URL: Record<string, string | undefined> = {
  development: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api',
  staging: process.env.EXPO_PUBLIC_API_BASE_URL,
  production: process.env.EXPO_PUBLIC_API_BASE_URL,
};

const config: ExpoConfig = {
  name: 'ORIVON Mobile',
  slug: 'orivon-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'orivon-mobile',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'cl.orivon.mobile',
  },
  android: {
    package: 'cl.orivon.mobile',
    adaptiveIcon: {
      backgroundColor: '#1D6E63',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
    // Marcha Blanca 1 (PWA): estos campos son metadata declarativa de la
    // config type de Expo -- el export estático real (Metro + Expo Router,
    // `output: 'static'`) NO genera manifest.json a partir de ellos
    // (confirmado empíricamente: un export limpio sin tocar nada más no
    // produce ningún manifest en `dist/`). La fuente real del manifest y
    // de la metadata de iOS es `public/manifest.json` + `src/app/+html.tsx`
    // (Expo Router copia `public/` tal cual al root de `dist/`). Se dejan
    // estos campos igual, coherentes con esos archivos, por si alguna
    // herramienta de Expo (doctor, EAS) los llega a leer.
    name: 'ORIVON',
    shortName: 'ORIVON',
    display: 'standalone',
    themeColor: '#1D6E63',
    backgroundColor: '#F4F6F8',
    barStyle: 'black-translucent',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#1D6E63',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appEnv: APP_ENV,
    apiBaseUrl: DEFAULT_API_BASE_URL[APP_ENV],
  },
};

export default config;
