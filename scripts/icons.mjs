// Erzeugt die App-Symbole aus einer SVG-Vorlage. Aufruf: npm run icons
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const zeichen = (rand, ecke) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${ecke}" fill="#F7F5EF"/>
<g transform="translate(${rand} ${rand}) scale(${(512 - 2 * rand) / 512})">
<path d="M112 28h288v456L256 392 112 484Z" fill="#2F6B4F"/>
<ellipse cx="256" cy="150" rx="68" ry="86" fill="#F7F5EF"/>
<ellipse cx="256" cy="142" rx="42" ry="57" fill="#D9432F"/>
<rect x="240" y="222" width="32" height="126" rx="16" fill="#F7F5EF"/>
</g></svg>`;

const browser = await chromium.launch();
const seite = await browser.newPage();
const png = async (name, groesse, svg) => {
  await seite.setViewportSize({ width: groesse, height: groesse });
  await seite.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await seite.screenshot({ path: `public/${name}`, omitBackground: true });
};
await writeFile('public/icon.svg', zeichen(24, 112));
await png('icon-192.png', 192, zeichen(24, 112));
await png('icon-512.png', 512, zeichen(24, 112));
await png('icon-180.png', 180, zeichen(36, 0));
await png('icon-maske-512.png', 512, zeichen(80, 0));
await browser.close();
