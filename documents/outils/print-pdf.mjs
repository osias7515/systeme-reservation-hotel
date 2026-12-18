// Convertit un fichier HTML local en PDF via le protocole DevTools.
// Usage : node documents/outils/print-pdf.mjs <fichier.html> <sortie.pdf> [port]
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , input, output, portArg] = process.argv;
if (!input || !output) {
  console.error('Usage : node documents/outils/print-pdf.mjs <fichier.html> <sortie.pdf> [port]');
  process.exit(1);
}
const port = portArg || process.env.CDP_PORT || '9223';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`http://localhost:${port}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
if (!page) throw new Error('Aucune cible de page dans Edge.');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });

let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', {
  media: 'print',
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});

const url = pathToFileURL(resolve(input)).href;
await send('Page.navigate', { url });
await sleep(2500);

// Attendre les polices et toutes les images (max 15 s).
for (let i = 0; i < 30; i++) {
  const { result } = await send('Runtime.evaluate', {
    expression: `(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const imgs = [...document.images];
      await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
        setTimeout(r, 8000);
      })));
      return imgs.length + ' images, prÃªtes=' + imgs.every(i => i.complete);
    })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (String(result?.value || '').includes('prÃªtes=true')) break;
  await sleep(500);
}

const pdf = await send('Page.printToPDF', {
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: false,
  margin: { top: 0, bottom: 0, left: 0, right: 0 },
});

await writeFile(output, Buffer.from(pdf.data, 'base64'));
console.log(`${output} â€” ${(pdf.data.length * 0.75 / 1024).toFixed(0)} Ko`);
ws.close();
