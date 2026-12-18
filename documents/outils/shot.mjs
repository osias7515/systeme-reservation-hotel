// QA screenshot helper â€” drives Edge/Chrome through the DevTools protocol.
// Usage: node documents/outils/shot.mjs <url> <out.png> [width] [height] [--admin] [--full]
const [, , url, out, w = '1440', h = '950', ...flags] = process.argv;
const admin = flags.includes('--admin');
const full = flags.includes('--full');
const width = Number(w);
const height = Number(h);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`http://localhost:${process.env.CDP_PORT || 9222}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
if (!page) throw new Error('No page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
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
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});

if (admin) {
  const res = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@reho.bj',
      password: 'admin1234',
    }),
  });
  const session = await res.json();
  await send('Page.navigate', { url: 'http://localhost:5173/?nopreload=1' });
  await sleep(1200);
  await send('Runtime.evaluate', {
    expression: `localStorage.setItem('reho.token', ${JSON.stringify(
      session.token,
    )}); localStorage.setItem('reho.user', ${JSON.stringify(
      JSON.stringify(session.user),
    )});`,
  });
}

if (flags.includes('--logout')) {
  await send('Page.navigate', { url: 'http://localhost:5173/?nopreload=1' });
  await sleep(1200);
  await send('Runtime.evaluate', {
    expression: `localStorage.removeItem('reho.token'); localStorage.removeItem('reho.user');`,
  });
}

await send('Page.navigate', { url });
await sleep(4200);

let clip;
if (full) {
  const metrics = await send('Page.getLayoutMetrics');
  const size = metrics.cssContentSize || metrics.contentSize;
  clip = { x: 0, y: 0, width: size.width, height: Math.min(size.height, 16000), scale: 1 };
  await sleep(800);
}

const shot = await send('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: full,
  ...(clip ? { clip } : {}),
});
const fs = await import('node:fs');
fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
console.log(`${out} â€” ${(shot.data.length * 0.75 / 1024).toFixed(0)} KB`);
ws.close();
