/* CDP 实测工具：无第三方依赖，使用 Node 22 内置 WebSocket。
   用法：node tools/measure.mjs [baseUrl]
   输出：evidence/*.png 与 evidence/report.json */

import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const BASE = process.argv[2] || 'http://127.0.0.1:4173/prototype/at/';
const OUT = path.resolve(new URL('../evidence/', import.meta.url).pathname);
const CHROME = '/opt/google/chrome/chrome';
const PORT = 9333;
const PROFILE = '/tmp/at-cdp-profile';

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.handlers.get(msg.method) || [];
        list.forEach((fn) => fn(msg.params));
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  return res.json();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await rm(PROFILE, { recursive: true, force: true });

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--no-proxy-server',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let stderr = '';
  chrome.stderr.on('data', (d) => { stderr += d.toString(); });

  try {
    let version = null;
    for (let i = 0; i < 50; i++) {
      try {
        version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`);
        break;
      } catch (e) { await sleep(150); }
    }
    if (!version) throw new Error('Chrome CDP not reachable\n' + stderr.slice(-2000));

    const target = await fetchJson(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });
    const cdp = new CDP(ws);

    const consoleErrors = [];
    cdp.on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push(p.exceptionDetails?.text || 'exception');
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args?.map((a) => a.value || a.description).join(' '));
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Performance.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

    let requests = [];
    let responses = new Map();
    cdp.on('Network.requestWillBeSent', (p) => {
      requests.push({ url: p.request.url, type: p.type, method: p.request.method });
    });
    cdp.on('Network.responseReceived', (p) => {
      responses.set(p.requestId, { url: p.response.url, status: p.response.status, type: p.type, fromDiskCache: p.response.fromDiskCache });
    });
    cdp.on('Network.loadingFinished', (p) => {
      const r = responses.get(p.requestId);
      if (r) r.bytes = p.encodedDataLength;
    });

    async function setViewport(width, height, mobile = false) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: mobile ? 2 : 1, mobile,
        screenWidth: width, screenHeight: height
      });
    }

    async function setMotion(reduce) {
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }]
      });
    }

    async function waitReady(timeout = 12000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const r = await cdp.send('Runtime.evaluate', {
          expression: `document.body.classList.contains('is-ready')`,
          returnByValue: true
        });
        if (r.result.value === true) return true;
        await sleep(150);
      }
      return false;
    }

    async function evaluate(expression) {
      const r = await cdp.send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true
      });
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
      return r.result.value;
    }

    async function shot(name) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      await writeFile(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    }

    async function load(url, width, height, { mobile = false, reduce = false, wait = 2600 } = {}) {
      requests = [];
      responses = new Map();
      await setViewport(width, height, mobile);
      await setMotion(reduce);
      await cdp.send('Page.navigate', { url });
      await waitReady();
      await sleep(wait);
    }

    const report = {
      generatedAt: new Date().toISOString(),
      base: BASE,
      chrome: version['Browser'],
      runs: []
    };

    // 1280 首页：先抓加载器，再等就绪
    await setViewport(1280, 800, false);
    await setMotion(false);
    await cdp.send('Page.navigate', { url: BASE + 'index.html' });
    await sleep(1750);
    await shot('1280-loader.png');
    await waitReady();
    await sleep(2400);
    console.error('CONSOLE:', consoleErrors);
    const heroInfo = await evaluate(`({
      title: document.title,
      page: document.body.dataset.atPage,
      ready: document.body.classList.contains('is-ready'),
      hud: document.body.classList.contains('hud'),
      scrollHeight: document.documentElement.scrollHeight,
      viewport: [innerWidth, innerHeight],
      dpr: devicePixelRatio
    })`);
    await shot('1280-home.png');
    const homeMeasure = await evaluate('AT.measure(3000)');
    const homeAudit = await evaluate('AT.audit()');
    const homePerf = await evaluate('AT.perf');
    const homeTiming = await evaluate('AT.timing()');
    await evaluate(`window.scrollTo({top: document.querySelector('#overview').offsetTop, behavior: 'instant'})`);
    await sleep(1200);
    await shot('1280-overview.png');
    await evaluate(`window.scrollTo({top: document.querySelector('#chapters').offsetTop, behavior: 'instant'})`);
    await sleep(1000);
    await shot('1280-chapters.png');

    report.runs.push({
      name: 'home-1280',
      viewport: [1280, 800],
      reduce: false,
      info: heroInfo,
      measure: homeMeasure,
      perf: homePerf,
      timing: homeTiming,
      audit: homeAudit,
      requests: requests.map((r) => ({ url: r.url, type: r.type })),
      responses: [...responses.values()].map((r) => ({ url: r.url, status: r.status, bytes: r.bytes || 0 }))
    });

    // lite 模式（跳过全屏背景着色，粒子降级）
    await load(BASE + 'index.html?lite=1&hq=1', 1280, 800, { wait: 2200 });
    const liteMeasure = await evaluate('AT.measure(2500)');
    const litePerf = await evaluate('AT.perf');
    await shot('1280-lite.png');
    report.runs.push({
      name: 'home-1280-lite',
      viewport: [1280, 800],
      reduce: false,
      measure: liteMeasure,
      perf: litePerf
    });

    // 390 首页
    await load(BASE + 'index.html', 390, 844, { mobile: true, wait: 2600 });
    await shot('390-home.png');
    const mobileMeasure = await evaluate('AT.measure(2500)');
    const mobileAudit = await evaluate('AT.audit()');
    await evaluate(`window.scrollTo({top: document.querySelector('#domains').offsetTop, behavior: 'instant'})`);
    await sleep(1100);
    await shot('390-domains.png');
    report.runs.push({
      name: 'home-390',
      viewport: [390, 844],
      reduce: false,
      measure: mobileMeasure,
      audit: mobileAudit,
      requests: requests.map((r) => ({ url: r.url, type: r.type })),
      responses: [...responses.values()].map((r) => ({ url: r.url, status: r.status, bytes: r.bytes || 0 }))
    });

    // 内页 1280
    await load(BASE + 'inner.html?ch=3', 1280, 800, { wait: 2400 });
    await shot('1280-inner.png');
    const innerMeasure = await evaluate('AT.measure(2500)');
    const innerAudit = await evaluate('AT.audit()');
    await evaluate(`window.scrollTo({top: document.querySelector('#s32').offsetTop, behavior: 'instant'})`);
    await sleep(1000);
    await shot('1280-inner-env.png');
    report.runs.push({
      name: 'inner-1280',
      viewport: [1280, 800],
      reduce: false,
      measure: innerMeasure,
      audit: innerAudit
    });

    // reduced motion 1280
    await load(BASE + 'index.html', 1280, 800, { reduce: true, wait: 1600 });
    await shot('1280-reduced-motion.png');
    const reducedMeasure = await evaluate('AT.measure(800)');
    const reducedInfo = await evaluate(`({
      reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
      loaderHidden: getComputedStyle(document.querySelector('#loader')).display === 'none' || document.querySelector('#loader').classList.contains('is-hidden'),
      cursorVisible: getComputedStyle(document.querySelector('#cursor-ring')).display !== 'none',
      rafAnimating: AT.scene.running
    })`);
    report.runs.push({
      name: 'home-1280-reduced',
      viewport: [1280, 800],
      reduce: true,
      measure: reducedMeasure,
      info: reducedInfo
    });

    // 无 WebGL 降级 1280
    await load(BASE + 'index.html?no-gl=1', 1280, 800, { wait: 1600 });
    await shot('1280-no-webgl.png');
    const fallbackInfo = await evaluate(`({
      noWebgl: document.documentElement.classList.contains('no-webgl'),
      posterOpacity: getComputedStyle(document.querySelector('.stage-poster')).opacity,
      canvasDisplay: getComputedStyle(document.querySelector('#gl')).display,
      ready: document.body.classList.contains('is-ready')
    })`);
    const fallbackFrames = await evaluate('AT.measureFrames(2000)');
    report.runs.push({
      name: 'home-1280-no-webgl',
      viewport: [1280, 800],
      reduce: false,
      info: fallbackInfo,
      measure: fallbackFrames
    });

    // 回 1280 检查控制台错误
    report.consoleErrors = consoleErrors;

    await writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    ws.close();
  } finally {
    chrome.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
