import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { APP } from './src/config/app.ts';

// Relative Pfade: Die App läuft unter jedem Repo-Namen, ohne dass hier etwas geändert werden muss.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'app-name',
      transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP.name).replaceAll('%APP_BESCHREIBUNG%', APP.beschreibung),
    },
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'icon-180.png', 'schriften-lizenz.txt'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], cleanupOutdatedCaches: true, navigateFallbackDenylist: [/\.txt$/] },
      manifest: {
        id: APP.datenbank, name: APP.name, short_name: APP.kurzname, description: APP.beschreibung, lang: 'de',
        start_url: '.', scope: '.', display: 'standalone', orientation: 'portrait',
        background_color: '#F7F5EF', theme_color: '#F7F5EF', categories: ['food', 'lifestyle'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maske-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
