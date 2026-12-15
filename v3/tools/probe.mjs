/* 轻量探针：node tools/probe.mjs <url> "<js expression>" */
import { spawn } from 'node:child_process';

const CHROME = process.env.CHROME || '/opt/google/chrome/chrome';
const url = process.argv[2];
const expr = process.argv[3] || 'document.title';
const port = 9333;
const child = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/probe-${Date.now()}`,
  '--window-size=1280,800', 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  await sleep(900);
  const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  const target = await res.json();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await send('Runtime.enable');
  await sleep(1800);
  const out = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  console.log(JSON.stringify(out.result?.result?.value ?? out.result, null, 2));
} finally {
  try { ws && ws.close(); } catch (e) { /* ignore */ }
  child.kill('SIGKILL');
}
