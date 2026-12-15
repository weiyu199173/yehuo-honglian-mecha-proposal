/* 动效原型实测：CDP，无第三方依赖（Node 22 内置 WebSocket / zlib）。
   用法：node tools/measure.mjs [baseUrl]
   产出：evidence/*.png、evidence/report.json */

import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BASE = process.argv[2] || 'http://127.0.0.1:4174/prototype/motion/';
const ROOT = path.resolve(new URL('../', import.meta.url).pathname);
const OUT = path.join(ROOT, 'evidence');
const CHROME = process.env.CHROME || '/opt/google/chrome/chrome';
const PORT = 9341;
const PROFILE = '/tmp/motion-cdp-profile';

const PAGES = ['index.html', 'opening.html', 'chapter.html', 'register.html'];
const VIEWS = [
  { name: '1280', w: 1280, h: 800, mobile: false },
  { name: '390', w: 390, h: 844, mobile: true }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      } else if (m.method) {
        (this.handlers.get(m.method) || []).forEach((fn) => fn(m.params));
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
}

async function evaluate(cdp, expression, awaitPromise = false) {
  const r = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue: true,
    allowUnsafeEvalBlockedByCSP: true
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + expression.slice(0, 60));
  return r.result.value;
}

function gzipSizes() {
  return ['motion.css', 'motion.js', ...PAGES].map((f) => {
    const p = path.join(ROOT, f);
    const buf = readFileSync(p);
    return { file: f, bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length };
  });
}

function sourceExternalRefs() {
  const hits = [];
  const re = /(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']|@import\s+url\(["']?(https?:\/\/[^"')]+)/gi;
  for (const f of ['motion.css', 'motion.js', ...PAGES]) {
    const text = readFileSync(path.join(ROOT, f), 'utf8');
    let m;
    while ((m = re.exec(text))) hits.push({ file: f, url: m[1] || m[2] });
    // 只看真正会发请求的引用；xmlns 与 data: URI 不算
  }
  return hits;
}

async function main() {
  if (!existsSync(CHROME)) throw new Error('找不到 Chrome：' + CHROME);
  await mkdir(OUT, { recursive: true });
  await rm(PROFILE, { recursive: true, force: true });

  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
    '--no-proxy-server', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--disable-lcd-text', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let stderr = '';
  chrome.stderr.on('data', (d) => { stderr += d.toString(); });

  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      target = list.find((t) => t.type === 'page');
    } catch (e) { /* 还没起来 */ }
  }
  if (!target) throw new Error('CDP 未就绪\n' + stderr.slice(-400));

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  const cdp = new CDP(ws);

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');

  const report = {
    generated: new Date().toISOString(),
    base: BASE,
    chrome: (await cdp.send('Browser.getVersion')).product,
    files: gzipSizes(),
    sourceExternalRefs: sourceExternalRefs(),
    pages: []
  };

  let consoleErrors = [];
  let requests = [];
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value || a.description).join(' '));
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    consoleErrors.push(p.exceptionDetails.text + ' ' + (p.exceptionDetails.exception?.description || ''));
  });
  cdp.on('Network.requestWillBeSent', (p) => requests.push(p.request.url));

  const origin = new URL(BASE).origin;

  async function goto(page, view) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: view.w, height: view.h, deviceScaleFactor: 1, mobile: view.mobile
    });
    consoleErrors = [];
    requests = [];
    await cdp.send('Page.navigate', { url: BASE + page });
    await sleep(500);
    await evaluate(cdp, 'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))', true);
  }

  async function shot(url) {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(path.join(OUT, url), Buffer.from(data, 'base64'));
  }

  const shotExpr = (js) => `(async()=>{ ${js}; await new Promise(r=>setTimeout(r,60)); return window.__MOTION_LOG.slice(); })()`;

  // 1) 静态截图 + 交互镜头
  for (const view of VIEWS) {
    for (const page of PAGES) {
      await goto(page, view);
      let shots = [];
      let fps = null;
      if (page === 'opening.html') {
        await sleep(1500);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
        fps = await evaluate(cdp, `new Promise(r=>{let n=0,t0=performance.now();(function f(t){n++;t-t0<600?requestAnimationFrame(f):r(Math.round(n/((t-t0)/1000)))})(t0)})`, true);
        await evaluate(cdp, "document.querySelector('#enter').click()");
        await sleep(700);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
      } else if (page === 'chapter.html') {
        await sleep(200);
        await evaluate(cdp, "document.querySelector('#next').click()");
        await sleep(750);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
        fps = await evaluate(cdp, `new Promise(r=>{let n=0,t0=performance.now();(function f(t){n++;t-t0<600?requestAnimationFrame(f):r(Math.round(n/((t-t0)/1000)))})(t0)})`, true);
      } else if (page === 'register.html') {
        await sleep(600);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
        await evaluate(cdp, "document.querySelector('[data-filter=\"P0\"]').click()");
        await sleep(700);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
      } else {
        await sleep(200);
        await evaluate(cdp, "document.querySelector('.lrow').click()");
        await sleep(600);
        shots = await evaluate(cdp, 'window.__MOTION_LOG.slice()');
      }
      await shot(`${view.name}-${page.replace('.html', '')}.png`);
      report.pages.push({
        page, viewport: view.name, screenshot: `${view.name}-${page.replace('.html', '')}.png`,
        consoleErrors: consoleErrors.slice(),
        externalRequests: requests.filter((u) => !u.startsWith(origin) && !u.startsWith('data:')),
        shots, fps
      });
    }
  }

  // 2) reduced-motion 审计（1280）
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  });
  for (const page of PAGES) {
    await goto(page, VIEWS[0]);
    let run;
    if (page === 'opening.html') run = "document.querySelector('#skip').click()";
    else if (page === 'chapter.html') run = "document.querySelector('#next').click()";
    else if (page === 'register.html') run = "document.querySelector('[data-filter=\"P0\"]').click()";
    else run = "document.querySelector('.lrow').click()";
    await sleep(300);
    await evaluate(cdp, run);
    await sleep(260);
    const probe = await evaluate(cdp, `(() => {
      const anims = document.getAnimations().filter(a => a.playState === 'running' || a.playState === 'finished');
      let moved = 0;
      for (const a of anims) {
        const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        if (kf.some(k => k.transform && k.transform !== 'none')) moved++;
      }
      return { mode: document.documentElement.dataset.motion, moving: moved, total: anims.length,
               log: window.__MOTION_LOG.slice(-4) };
    })()`);
    report.pages.push({ page, viewport: '1280-reduced', probe });
  }
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  // 3) 帧成本：idle / 换场中（带颗粒层）/ 换场中（?nograin=1）
  const frameProbe = (ms) => `new Promise(r=>{const a=[];const t0=performance.now();let last=t0;
    (function f(t){a.push(t-last);last=t;if(t-t0<${ms})requestAnimationFrame(f);else{
      a.sort((x,y)=>x-y);r({n:a.length,p50:Math.round(a[Math.floor(a.length*0.5)]),
      p95:Math.round(a[Math.floor(a.length*0.95)]),max:Math.round(a[a.length-1])})}})(t0)})`;

  report.perf = { viewport: '1280', note: 'headless + SwiftShader 软件光栅，非真机 GPU 数据' };
  await goto('chapter.html', VIEWS[0]);
  report.perf.idle = await evaluate(cdp, frameProbe(800), true);
  await evaluate(cdp, "document.querySelector('#next').click()");
  report.perf.shotWithGrain = await evaluate(cdp, frameProbe(800), true);
  await goto('chapter.html?nograin=1', VIEWS[0]);
  await evaluate(cdp, "document.querySelector('#next').click()");
  report.perf.shotNoGrain = await evaluate(cdp, frameProbe(800), true);

  // 4) 结论
  const allShots = report.pages.filter((p) => p.shots).flatMap((p) => p.shots.map((s) => Object.assign({ page: p.page }, s)));
  const timed = allShots.filter((s) => s.type === 'shot');
  report.summary = {
    externalRefs: report.sourceExternalRefs.length,
    externalRequests: report.pages.reduce((n, p) => n + (p.externalRequests ? p.externalRequests.length : 0), 0),
    consoleErrors: report.pages.reduce((n, p) => n + (p.consoleErrors ? p.consoleErrors.length : 0), 0),
    shots: timed.length,
    overBudget: timed.filter((s) => s.over).length,
    maxDeviationPct: timed.length
      ? Math.max(...timed.map((s) => Math.abs(s.actual - s.planned) / Math.max(1, s.planned) * 100)).toFixed(1)
      : null,
    reducedMoving: report.pages.filter((p) => p.probe).reduce((n, p) => n + p.probe.moving, 0),
    gzipKB: Object.fromEntries(report.files.map((f) => [f.file, +(f.gzip / 1024).toFixed(1)]))
  };

  await writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  ws.close();
  chrome.kill('SIGKILL');
}

main().catch(async (e) => {
  console.error('FAILED:', e.message);
  process.exit(1);
});
