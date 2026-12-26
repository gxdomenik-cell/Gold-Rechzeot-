import { defineConfig } from '@playwright/test';

/** Über PORT laufen mehrere Durchgänge nebeneinander. */
const PORT = Number(process.env.PORT ?? 4180);
/** Läuft gegen den fertigen Build in einem Unterordner, genau wie später auf GitHub Pages. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  maxFailures: 12,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://localhost:${PORT}/gute-rezepte/`, locale: 'de-DE', timezoneId: 'Europe/Berlin',
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', actionTimeout: 5_000, trace: 'on-first-retry',
  },
  projects: [
    { name: 'handy-375', use: { viewport: { width: 375, height: 667 } } },
    { name: 'handy-430', use: { viewport: { width: 430, height: 932 } } },
  ],
  webServer: { command: `node scripts/server.mjs ${PORT} /gute-rezepte/`, url: `http://localhost:${PORT}/gute-rezepte/`, reuseExistingServer: false },
});
