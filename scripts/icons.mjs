// Erzeugt die App-Symbole aus einer SVG-Vorlage. Aufruf: npm run icons
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const zeichen = (rand, ecke) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${ecke}" fill="#143426"/>
<g transform="translate(${rand + (512 - 2 * rand) * (8 / 112)} ${rand}) scale(${(512 - 2 * rand) / 112})">
<path d="M18 0h60a18 18 0 0 1 18 18v88a6 6 0 0 1-9.200 5L48 88 9.200 111A6 6 0 0 1 0 106V18A18 18 0 0 1 18 0Z" fill="#D8F654"/>
<ellipse cx="48" cy="33" rx="16" ry="20" fill="#143426"/>
<path d="M41 24c2-4.500 6-6.500 9.500-6" fill="none" stroke="#D8F654" stroke-width="4" stroke-linecap="round"/>
<rect x="43.500" y="46" width="9" height="33" rx="4.500" fill="#143426"/>
</g></svg>`;

const browser = await chromium.launch();
const seite = await browser.newPage();
const png = async (name, groesse, svg) => {
  await seite.setViewportSize({ width: groesse, height: groesse });
  await seite.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await seite.screenshot({ path: `public/${name}`, omitBackground: true });
};
await writeFile('public/icon.svg', zeichen(88, 112));
await png('icon-192.png', 192, zeichen(88, 112));
await png('icon-512.png', 512, zeichen(88, 112));
await png('icon-180.png', 180, zeichen(96, 0));
await png('icon-maske-512.png', 512, zeichen(128, 0));
await browser.close();
