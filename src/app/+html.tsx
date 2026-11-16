import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Reemplaza el shell HTML por defecto del export web estático de Expo
 * Router (Marcha Blanca 1 — PWA). Sin esto, `web.favicon`/viewport quedan
 * bien pero no hay manifest ni metadata de iOS -- confirmado leyendo el
 * `dist/index.html` generado antes de este archivo (solo traía viewport +
 * favicon, nada de `apple-mobile-web-app-*` ni `<link rel="manifest">`).
 *
 * `manifest.json` y los iconos PWA viven en `public/` (Expo Router copia
 * ese directorio tal cual al root de `dist/`), así que las rutas acá son
 * absolutas (`/manifest.json`, `/icons/...`), no assets procesados por el
 * bundler.
 *
 * El `<title>` NO se pone acá a propósito: Expo Router ya reserva un
 * `<title data-rh="true">` vacío en este mismo `<head>` (mecanismo de
 * react-helmet-async), y los navegadores usan el PRIMER `<title>` del
 * documento -- uno estático puesto acá quedaría ignorado. Se fija en
 * `src/app/_layout.tsx` vía `<Head>` de `expo-router/head`, que rellena
 * ese mismo placeholder en vez de crear uno competidor.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />

        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1D6E63" />

        {/* iOS Safari no lee <meta name="theme-color">/manifest para el modo
            standalone -- necesita estas tres etiquetas específicas para que
            "Agregar a Inicio" abra sin la barra de Safari. */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="ORIVON" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />

        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
