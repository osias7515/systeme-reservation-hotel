// Génère les captures de code pour le dossier Word.
// Usage : node documents/outils/code-shots.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)); // documents/outils
const ROOT = resolve(HERE, '..', '..');               // racine du projet
const OUT = resolve(HERE, '..', 'captures-code');     // documents/captures-code
mkdirSync(OUT, { recursive: true });

const SNIPPETS = [
  {
    id: '01-bookings-service',
    file: 'code/api/src/bookings/bookings.service.ts',
    title: 'Création transactionnelle + anti-double réservation',
    start: 'private async createInternal',
    end: 'async createPublic',
  },
  {
    id: '02-auth-service',
    file: 'code/api/src/auth/auth.service.ts',
    title: 'Connexion : bcrypt + signature du jeton JWT',
    start: 'async login',
    end: '}\n}',
    whole: true,
  },
  {
    id: '03-mail-service',
    file: 'code/api/src/mail/mail.service.ts',
    title: 'Envoi du ticket : SMTP ou archive locale',
    start: 'async sendTicket',
    end: null,
  },
  {
    id: '04-ticket-template',
    file: 'code/api/src/mail/ticket.template.ts',
    title: 'Ticket : lien signé et fichier calendrier ICS',
    start: 'export function ticketUrl',
    end: 'export function renderTicketBody',
  },
  {
    id: '05-api-client',
    file: 'code/web/src/lib/api.ts',
    title: 'Client API : jeton, erreurs, nettoyage du 401',
    start: 'async function request',
    end: 'export const api',
  },
  {
    id: '06-booking-page',
    file: 'code/web/src/pages/BookingPage.tsx',
    title: 'Page de réservation : envoi du formulaire',
    start: 'const submit = async',
    end: '\n  return (',
  },
  {
    id: '07-auth-context',
    file: 'code/web/src/context/AuthContext.tsx',
    title: 'Contexte d’authentification : reprise de session',
    start: 'export function AuthProvider',
    end: 'export function useAuth',
  },
  {
    id: '08-theme',
    file: 'code/web/src/styles.css',
    title: 'Design system Tailwind 4 : palette et typographies',
    start: '@theme {',
    end: '@layer base',
  },
];

const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function color(html) {
  return html
    .replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>')
    .replace(/(&#039;[^&\n]*?&#039;|'[^'\n]*?')/g, '<span class="s">$1</span>');
}

const slices = [];
for (const s of SNIPPETS) {
  let code = readFileSync(resolve(ROOT, s.file), 'utf8').replace(/\r\n/g, '\n');
  if (!s.whole) {
    const a = code.indexOf(s.start);
    if (a === -1) throw new Error(`marqueur introuvable (${s.id}) : ${s.start}`);
    const b = s.end ? code.indexOf(s.end, a + s.start.length) : code.length;
    if (b === -1) throw new Error(`marqueur introuvable (${s.id}) : ${s.end}`);
    code = code.slice(a, b);
  }
  code = code.replace(/\s+$/, '');
  const lines = code.split('\n');
  const body = lines
    .map(
      (line, i) =>
        `<span class="ln">${String(i + 1).padStart(2, ' ')}</span>${color(
          esc(line) || ' ',
        )}`,
    )
    .join('\n');
  slices.push({ ...s, body, count: lines.length });
  console.log(`${s.id} : ${lines.length} lignes`);
}

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 30px 0; background: #f5efe6; font-family: 'Segoe UI', Arial, sans-serif; }
  .card { width: 1060px; margin: 0 auto 44px; background: #ffffff; border: 1px solid #e2d6c2; border-radius: 10px; overflow: hidden; }
  .head { background: #10241e; color: #f5efe6; padding: 13px 22px; display: flex; align-items: baseline; justify-content: space-between; gap: 20px; }
  .head b { font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 17px; }
  .head span { font-family: Consolas, monospace; font-size: 12px; color: #d9c39a; }
  pre { margin: 0; padding: 18px 22px 20px; font: 13px/1.62 Consolas, 'Courier New', monospace; color: #201c18; white-space: pre; tab-size: 2; }
  .ln { display: inline-block; width: 40px; color: #b6a992; }
  .c { color: #7c8f6f; font-style: italic; }
  .s { color: #a4543a; }
</style></head><body>
${slices
  .map(
    (s) => `<section class="card" id="${s.id}">
  <div class="head"><b>${esc(s.title)}</b><span>${esc(s.file)}</span></div>
  <pre>${s.body}</pre>
</section>`,
  )
  .join('\n')}
</body></html>`;

const htmlPath = resolve(OUT, 'code-shots.html');
writeFileSync(htmlPath, html, 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = process.env.CDP_PORT || '9230';
const created = await (
  await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method: 'PUT' })
).json();
const page = created;
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok, ko) => {
  ws.onopen = ok;
  ws.onerror = ko;
});
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve: ok, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : ok(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((ok, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve: ok, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1200,
  height: 1600,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
await sleep(1200);
await send('Runtime.evaluate', {
  expression: 'document.fonts.ready.then(() => true)',
  awaitPromise: true,
});
await sleep(400);

for (const s of slices) {
  const { result } = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.getElementById('${s.id}');
      const r = el.getBoundingClientRect();
      return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
    })()`,
    returnByValue: true,
  });
  const box = result.value;
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 2 },
  });
  const file = resolve(OUT, `${s.id}.png`);
  writeFileSync(file, Buffer.from(shot.data, 'base64'));
  console.log(`${file} — ${Math.round((shot.data.length * 0.75) / 1024)} Ko`);
}
ws.close();
