// Sucht in allen Dateien, die ins Repo gehören, nach Schlüsseln und Passwörtern. Aufruf: npm run secrets
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MUSTER = [
  ['privater Schlüssel', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub-Schlüssel', /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/],
  ['Supabase-Schlüssel', /\bsb_secret_[A-Za-z0-9_-]{10,}|\bsbp_[a-f0-9]{30,}/],
  ['Token (JWT)', /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}/],
  ['API-Schlüssel', /\b(sk|rk)[-_](live|test|ant|proj)[-_][A-Za-z0-9_-]{10,}|\bAIza[A-Za-z0-9_-]{30,}|\bAKIA[A-Z0-9]{16}\b/],
  ['Zugangsdaten', /(service_role|secret|passw(or)?d|api_?key)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i],
];
const dateien = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((d) => d && !/\.(png|woff2)$|^package-lock\.json$/.test(d));
const funde = dateien.flatMap((datei) => {
  let text;
  try { text = readFileSync(datei, 'utf8'); } catch { return []; }
  return text.split('\n').flatMap((z, i) => MUSTER.filter(([, m]) => m.test(z)).map(([name]) => `${datei}:${i + 1} ${name}`));
});
if (funde.length > 0) {
  console.error(`Mögliche Schlüssel gefunden:\n${funde.join('\n')}`);
  process.exit(1);
}
console.log(`Keine Schlüssel in ${dateien.length} Dateien gefunden.`);
