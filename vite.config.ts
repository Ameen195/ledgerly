import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
  define: {
    // Shown in Settings so you can tell which build is running (useful when testing updates).
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Every page needs these three libraries, so they are loaded on the first
          // visit either way. Keeping each in its own file means an app update
          // (a new deploy) only re-downloads the small app chunk: the service worker
          // keeps the unchanged library files. Recharts is NOT listed: it stays in
          // the automatic lazy chunk used only by the charts.
          groups: [
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'router', test: /[\\/]node_modules[\\/]react-router[\\/]/, priority: 20 },
            { name: 'dexie', test: /[\\/]node_modules[\\/](dexie|dexie-react-hooks)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": a new service worker waits until the user clicks "Reload",
      // so an update never swaps code underneath someone mid-edit.
      registerType: 'prompt',
      // We register from React (useRegisterSW) to drive the update prompt.
      injectRegister: false,
      // The icons are already matched by globPatterns below; letting the plugin add
      // them again listed each one twice in the precache manifest.
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: 'Ledgerly — Offline Expense Tracker',
        short_name: 'Ledgerly',
        description: 'Private, offline-first expense tracking. Budgets and monthly insights. Your data stays on your device.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0F1113',
        theme_color: '#0F1113',
        lang: 'en',
        categories: ['finance', 'productivity'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          {
            name: 'Add expense',
            short_name: 'Add',
            url: '/?action=add-expense',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        // Precache the whole app shell: HTML, every JS chunk (including lazy
        // routes and charts), CSS, fonts and icons. After the first visit the
        // app loads with no network at all.
        // (manifest.webmanifest is added by the plugin itself.)
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Any in-app URL (e.g. /insights) opened offline gets the cached shell.
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // No runtimeCaching: the app makes no network requests for data.
        // (Manifest icons are matched by the glob above, so no includeAssets needed.)
      },
      devOptions: {
        // The SW is off in `npm run dev` to avoid stale-cache confusion.
        // Test offline with `npm run build; npm run preview`.
        enabled: false,
      },
    }),
  ],
  test: {
    // Our unit tests cover pure functions and Dexie (via fake-indexeddb), so a
    // plain Node environment is enough: no browser DOM emulation needed.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
