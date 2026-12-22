import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // The plugin injects the registration itself, so nothing in src/ imports
      // `virtual:pwa-register` and tsconfig needs no extra `types` entry.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      // No `includeAssets` — the workbox globPatterns below already match every
      // png/ico/svg in public/, and listing them twice duplicates precache entries.
      manifest: {
        name: 'CYG Finance',
        short_name: 'CYG',
        description: 'Bookkeeping business management for CYG Finance.',
        // The router's `*` catch-all redirects to /dashboard, and PrivateRoute
        // bounces to /login when signed out — so '/' opens the right screen either way.
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#0B1C2C',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Deliberately NOT matching wasm/tflite: the MediaPipe runtime is ~11MB
        // raw, and precaching it would make every PWA install download 11MB up
        // front for a feature most sessions never reach. It is picked up by the
        // runtimeCaching rule below instead — fetched once, on first use, then
        // served from cache forever.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // The main bundle passed workbox's 2 MiB default when axios joined it (2026-12-21,
        // ~2.07 → 2.12 MB); without this the build FAILS and the app shell stops being
        // precached. 3 MiB keeps it precached as before.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // The call notification's Answer / Decline buttons need a `notificationclick`
        // handler INSIDE the worker, and `generateSW` writes the worker itself. This is
        // the option workbox provides for exactly that; see public/notification-sw.js
        // for why this is preferred over switching to `injectManifest`.
        // ⚠️ The ?v= is load-bearing. registerSW.js registers with the default
        // updateViaCache: 'imports', so sw.js itself is always revalidated but an
        // IMPORTED script is served from the HTTP cache — an edit to
        // notification-sw.js would otherwise never reach a browser that already has
        // it. Bump this whenever that file changes.
        importScripts: ['/notification-sw.js?v=2'],
        // Imported above, so precaching it too would add a second copy to the manifest
        // and churn the worker's hash on every unrelated build.
        globIgnores: ['notification-sw.js'],
        runtimeCaching: [
          {
            // The face-detection model and its WASM runtime. Immutable for a given
            // build and same-origin, so CacheFirst is safe — unlike /api, which is
            // deliberately never cached (see the note below).
            urlPattern: ({ url }) => url.pathname.startsWith('/mediapipe/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'mediapipe-assets',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
        // The app uses createBrowserRouter, so unknown paths must fall back to the
        // shell — but every API helper uses a relative '/api' base, and without the
        // denylist the worker would answer those navigations with index.html.
        navigateFallback: 'index.html',
        // step2.md (2026-11-05): the Chrome extension download (/cyg-agent-extension.zip)
        // is a file, never the shell.
        navigateFallbackDenylist: [/^\/api/, /\.zip$/],
        // Deliberately no runtimeCaching for /api: every screen is live, per-user
        // authenticated data (mail, todos, internal messages), so caching it could
        // serve one user's data after logout. Installable, not offline-capable.
      },
      // Leave the service worker out of `npm run dev`; flip to true to test locally.
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        // The realtime WebSocket (`/api/realtime/ws`) upgrades through this same entry.
        ws: true,
      },
    },
  },
})
