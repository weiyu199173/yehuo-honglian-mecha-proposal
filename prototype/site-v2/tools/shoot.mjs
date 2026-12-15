/* CDP 实测与截图脚本（无第三方依赖，Node 22 内置 WebSocket）
   用法：node tools/shoot.mjs [baseUrl]
   输出：evidence/*.png 与 evidence/report.json */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.argv[2] || 'http://127.0.0.1:8899/prototype/site-v2/';
const OUT = path.resolve(new URL('../evidence/', import.meta.url).pathname);
const PORT = 9344;
const PROFILE = '/tmp/yhhl-v2-cdp';
const CHROME = process.env.CHROME || '/usr/local/bin/chromium';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        (this.handlers.get(msg.method) || []).forEach((fn) => fn(msg.params));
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

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  return res.json();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await rm(PROFILE, { recursive: true, force: true });
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
    '--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--font-render-hinting=none', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  chrome.stderr.on('data', (d) => { stderr += d.toString(); });

  try {
    let version = null;
    for (let i = 0; i < 60; i++) {
      try { version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`); break; }
      catch (e) { await sleep(200); }
    }
    if (!version) throw new Error('Chrome CDP 不可达\n' + stderr.slice(-1500));

    const target = await fetchJson(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const cdp = new CDP(ws);

    const consoleErrors = [];
    cdp.on('Runtime.exceptionThrown', (p) => consoleErrors.push(p.exceptionDetails?.text || 'exception'));
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push((p.args || []).map((a) => a.value || a.description).join(' '));
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

    let requests = [];
    let responses = new Map();
    cdp.on('Network.requestWillBeSent', (p) => requests.push({ url: p.request.url, type: p.type }));
    cdp.on('Network.responseReceived', (p) => responses.set(p.requestId, {
      url: p.response.url, status: p.response.status, type: p.type
    }));
    cdp.on('Network.loadingFinished', (p) => {
      const r = responses.get(p.requestId);
      if (r) r.bytes = p.encodedDataLength;
    });

    const evaluate = async (expression) => {
      const res = await cdp.send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true, userGesture: true
      });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails.exception?.description || ''));
      return res.result.value;
    };

    const setViewport = async (width, height, mobile, dpr = 1) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: dpr, mobile
      });
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    };

    const setReduced = async (reduce) => {
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }]
      });
    };

    const navigate = async (url, wait = 1300) => {
      requests = [];
      responses = new Map();
      await cdp.send('Page.navigate', { url });
      await sleep(wait);
      try { await evaluate("document.documentElement.style.scrollBehavior='auto'; 1"); } catch (e) { /* ignore */ }
    };

    const shot = async (name, fullPage = false) => {
      let clip;
      if (fullPage) {
        const h = await evaluate('Math.min(document.documentElement.scrollHeight, 12000)');
        clip = { x: 0, y: 0, width: 0, height: 0, scale: 1 };
        const vp = await evaluate('({w: innerWidth, h: innerHeight})');
        clip.width = vp.w;
        clip.height = h;
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: vp.w, height: h, deviceScaleFactor: 1, mobile: vp.w < 500
        });
        await sleep(500);
      }
      const res = await cdp.send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: !!fullPage, clip
      });
      await writeFile(path.join(OUT, name + '.png'), Buffer.from(res.data, 'base64'));
      if (fullPage) {
        await setViewport(lastVp.w, lastVp.h, lastVp.mobile, lastVp.dpr);
        await sleep(300);
      }
      return name;
    };

    let lastVp = { w: 1280, h: 800, mobile: false, dpr: 1 };
    const audit = async () => {
      const data = await evaluate(`(() => {
        const res = performance.getEntriesByType('resource').map(r => ({
          url: r.name, file: r.name.split('/').pop(), transfer: Math.round(r.transferSize || 0)
        }));
        const hosts = [...new Set(res.map(r => { try { return new URL(r.url).host } catch(e) { return location.host } }))];
        return {
          resources: res.length,
          files: res.map(r => r.file),
          external: res.filter(r => !r.url.startsWith(location.origin)).map(r => r.url),
          hosts,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: innerWidth,
          height: document.documentElement.scrollHeight,
          title: document.title,
          h1: document.querySelectorAll('h1').length,
          images: document.querySelectorAll('img').length,
          externalLinks: document.querySelectorAll('a[href^="http"]').length
        };
      })()`);
      data.transfer = await evaluate(`Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0))`);
      return data;
    };

    const runs = [];

    /* ---------- 1280 首页 ---------- */
    await setViewport(1280, 800, false, 1);
    lastVp = { w: 1280, h: 800, mobile: false, dpr: 1 };
    await setReduced(false);
    await navigate(BASE + 'index.html?skip=1', 2200);
    const homeAudit = await audit();
    const homePerf = await evaluate('AT.measure(1600)');
    await shot('1280-home');
    await evaluate(`window.scrollTo(0, document.querySelector('#shots').offsetTop - 20); 1`);
    await sleep(900);
    await shot('1280-home-shots');
    await evaluate(`window.scrollTo(0, document.querySelector('#index').offsetTop - 20); 1`);
    await sleep(1200);
    await shot('1280-home-index');
    await evaluate(`window.scrollTo(0, document.querySelector('#assembly').offsetTop - 20); 1`);
    await sleep(1500);
    const slotCheck = await evaluate(`({ canvas: !!document.querySelector('#assembly canvas'), viewer: !!window.YHHLSlots, first: Math.round(document.querySelector('#assembly').getBoundingClientRect().top) })`);
    await shot('1280-home-assembly');
    await evaluate(`window.scrollTo(0, document.querySelector('#ledger').offsetTop - 20); 1`);
    await sleep(900);
    await shot('1280-home-ledger');
    runs.push({ name: '1280-home', audit: homeAudit, perf: homePerf, slot: slotCheck, state: await evaluate('AT.state()') });

    /* ---------- 镜头播放（遮幅） ---------- */
    await evaluate(`window.scrollTo(0,0); document.querySelector('[data-play-shot="1"]').click(); 1`);
    await sleep(700);
    await shot('1280-shot-index');
    await evaluate(`document.querySelector('#shot-skip').click(); 1`);
    await sleep(300);

    /* ---------- 1280 章页 ---------- */
    await navigate(BASE + 'chapter-03.html?skip=1', 1800);
    const chapterAudit = await audit();
    const chapterSlot = await evaluate(`(() => {
      const slot = document.querySelector('.slot-figure');
      slot.scrollIntoView({ block: 'center' });
      return { slots: document.querySelectorAll('[data-slot]').length, viewer: !!window.YHHLSlots };
    })()`);
    await sleep(1300);
    await shot('1280-chapter-slot');
    await evaluate(`window.scrollTo(0,0); 1`);
    await shot('1280-chapter');
    await evaluate(`(() => { const el=document.querySelector('#s3-1-2'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 88); return 1; })()`);
    await sleep(900);
    await shot('1280-chapter-body');
    await evaluate(`(() => { const el=document.querySelector('#fig-topology'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 100); return 1; })()`);
    await sleep(700);
    await shot('1280-chapter-figure');
    await evaluate(`(() => { const el=document.querySelector('table.data'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 110); return 1; })()`);
    await sleep(700);
    await shot('1280-chapter-table');
    const chapterCheck = await evaluate(`(() => {
      const toc = document.querySelectorAll('.toc-list a').length;
      const links = [...document.querySelectorAll('.ctx-links a')].map(a => a.getAttribute('href'));
      document.querySelector('[data-review]').click();
      return { toc, links: links.length, review: document.body.classList.contains('review-on'), tables: document.querySelectorAll('table.data').length, rows: document.querySelectorAll('table.data tbody tr').length };
    })()`);
    runs.push({ name: '1280-chapter', audit: chapterAudit, check: chapterCheck, slot: chapterSlot });

    /* ---------- 1280 登记控制台 ---------- */
    await navigate(BASE + 'register.html?skip=1', 1200);
    await evaluate(`new Promise((resolve) => { const t = setInterval(() => { if (document.querySelectorAll('.reg-row').length) { clearInterval(t); resolve(1); } }, 80); setTimeout(() => { clearInterval(t); resolve(0); }, 2500); })`);
    const regAudit = await audit();
    const regCheck = await evaluate(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const rows = document.querySelectorAll('.reg-row').length;
      const loaded = document.querySelector('#reg-count').textContent;
      document.querySelector('#f-only').click();
      await wait(900);
      const p0rows = document.querySelectorAll('.reg-row').length;
      document.querySelector('[data-g="PWR"]').click();
      await wait(900);
      const pwr = document.querySelectorAll('.reg-row').length;
      const url = location.search;
      document.querySelector('#f-reset').click();
      await wait(700);
      const after = document.querySelectorAll('.reg-row').length;
      return { rows, loaded, p0rows, pwr, after, url, all: document.querySelector('#reg-count').textContent };
    })()`);
    await evaluate(`document.querySelector('#f-reset').click(); 1`);
    await sleep(500);
    await sleep(400);
    await shot('1280-register');
    await evaluate(`document.querySelector('.reg-row').click(); 1`);
    await sleep(700);
    await shot('1280-register-drawer');
    const drawerCheck = await evaluate(`(() => ({ open: document.querySelector('#drawer').open, title: document.querySelector('#drawer-body h2')?.textContent, hash: location.hash }))()`);
    await evaluate(`document.querySelector('#drawer [data-close]').click(); 1`);
    await sleep(300);
    runs.push({ name: '1280-register', audit: regAudit, check: regCheck, drawer: drawerCheck });

    /* ---------- 1280 决策 / 风险 ---------- */
    await navigate(BASE + 'decisions.html?skip=1', 1700);
    const decAudit = await audit();
    const decCheck = await evaluate(`(() => {
      document.querySelector('[data-id="D-07"]').click();
      const title = document.querySelector('#dec-detail h2')?.textContent;
      document.querySelector('[data-status="待决"]').click();
      const rows = document.querySelectorAll('.dec-row').length;
      return { title, openRows: rows, links: document.querySelectorAll('.dec-detail .dl div').length };
    })()`);
    await sleep(500);
    await shot('1280-decisions');
    await evaluate(`document.querySelector('[data-tab="risks"]').click(); 1`);
    await sleep(600);
    await shot('1280-risks');
    runs.push({ name: '1280-decisions', audit: decAudit, check: decCheck });

    /* ---------- 1280 关于 ---------- */
    await navigate(BASE + 'about.html?skip=1', 1500);
    const aboutAudit = await audit();
    await shot('1280-about');
    runs.push({ name: '1280-about', audit: aboutAudit });

    /* ---------- 1280 第 1 / 6 章、卷页、搜索、404 ---------- */
    await navigate(BASE + 'chapter-01.html?skip=1', 1600);
    const ch1Audit = await audit();
    const ch1Check = await evaluate(`({ toc: document.querySelectorAll('.toc-list a').length, slots: document.querySelectorAll('[data-slot]').length, figure: !!document.querySelector('#fig-architecture'), table: document.querySelectorAll('table.data').length, viewer: !!window.YHHLSlots })`);
    await shot('1280-chapter-01');
    runs.push({ name: '1280-chapter-01', audit: ch1Audit, check: ch1Check });

    await navigate(BASE + 'chapter-06.html?skip=1', 1600);
    const ch6Audit = await audit();
    const ch6Check = await evaluate(`({ toc: document.querySelectorAll('.toc-list a').length, slots: document.querySelectorAll('[data-slot]').length, tbd: document.querySelectorAll('.tbd-note').length })`);
    await shot('1280-chapter-06');
    runs.push({ name: '1280-chapter-06', audit: ch6Audit, check: ch6Check });

    await navigate(BASE + 'volume-02.html?skip=1', 1500);
    const volAudit = await audit();
    await shot('1280-volume-02');
    runs.push({ name: '1280-volume-02', audit: volAudit, check: { items: await evaluate(`document.querySelectorAll('.vol-item').length`) } });

    await navigate(BASE + 'search.html?skip=1', 1200);
    const searchAudit = await audit();
    await evaluate(`(() => { const q=document.querySelector('#q'); q.value='热管理'; q.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
    await sleep(1400);
    const searchCheck = await evaluate(`({ hits: document.querySelectorAll('.search-hit').length, state: document.querySelector('#search-state').textContent })`);
    await shot('1280-search');
    runs.push({ name: '1280-search', audit: searchAudit, check: searchCheck });

    await navigate(BASE + '404.html?skip=1', 1000);
    const errAudit = await audit();
    await shot('1280-404');
    runs.push({ name: '1280-404', audit: errAudit });

    /* ---------- 390 移动 ---------- */
    await setViewport(390, 844, true, 2);
    lastVp = { w: 390, h: 844, mobile: true, dpr: 2 };
    await navigate(BASE + 'index.html?skip=1', 2000);
    const mHome = await audit();
    const mHomeFirst = await evaluate(`(() => ({ heroNumbers: Math.round(document.querySelector('.hero-nums').getBoundingClientRect().top), shots: Math.round(document.querySelector('#shots').getBoundingClientRect().top + scrollY) }))()`);
    await shot('390-home');
    await evaluate(`window.scrollTo(0, document.querySelector('#shots').offsetTop - 10); 1`);
    await sleep(800);
    await shot('390-home-shots');
    await navigate(BASE + 'chapter-03.html?skip=1', 1600);
    const mChapter = await audit();
    await shot('390-chapter');
    await evaluate(`(() => { const el=document.querySelector('table.data'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 90); return 1; })()`);
    await sleep(600);
    await shot('390-chapter-table');
    await evaluate(`window.scrollTo(0,0); 1`);
    await evaluate(`document.querySelector('[data-toc-sheet]').click(); 1`);
    await sleep(500);
    await shot('390-chapter-toc');
    await evaluate(`document.querySelector('#toc-sheet [data-close]').click(); 1`);
    await navigate(BASE + 'register.html?skip=1', 1600);
    const mReg = await audit();
    const mRegFirst = await evaluate(`Math.round(document.querySelector('.reg-row').getBoundingClientRect().top + scrollY)`);
    await shot('390-register');
    await evaluate(`document.querySelector('.reg-row').click(); 1`);
    await sleep(600);
    await shot('390-register-drawer');
    await navigate(BASE + 'decisions.html?skip=1', 1500);
    const mDec = await audit();
    await shot('390-decisions');
    await navigate(BASE + 'volume-02.html?skip=1', 1400);
    const mVol = await audit();
    await shot('390-volume-02');
    await navigate(BASE + 'search.html?skip=1', 1200);
    const mSearch = await audit();
    await shot('390-search');
    runs.push({ name: '390-mobile', audit: { home: mHome, chapter: mChapter, register: mReg, decisions: mDec, volume: mVol, search: mSearch }, check: { mHomeFirst, mRegFirst } });

    /* ---------- reduced motion ---------- */
    await setViewport(1280, 800, false, 1);
    lastVp = { w: 1280, h: 800, mobile: false, dpr: 1 };
    await setReduced(true);
    await navigate(BASE + 'index.html', 1400);
    const reducedCheck = await evaluate(`(() => ({
      loader: !!document.querySelector('#loader'),
      raf: AT.scene ? AT.scene.running : null,
      reduce: document.documentElement.classList.contains('reduce-motion'),
      content: document.querySelectorAll('.reveal.is-in').length
    }))()`);
    await shot('1280-reduced-motion');
    runs.push({ name: '1280-reduced', check: reducedCheck });
    await setReduced(false);

    /* ---------- no WebGL ---------- */
    await navigate(BASE + 'index.html?skip=1&no-gl=1', 1600);
    const noGl = await evaluate(`(() => ({
      noWebgl: document.documentElement.classList.contains('no-webgl'),
      canvas: getComputedStyle(document.querySelector('#gl')).display,
      poster: getComputedStyle(document.querySelector('.stage-poster')).opacity
    }))()`);
    await shot('1280-no-webgl');
    runs.push({ name: '1280-no-webgl', check: noGl });

    /* ---------- 加载器 ---------- */
    await evaluate(`localStorage.clear(); 1`);
    await navigate(BASE + 'index.html', 520);
    await shot('1280-loader');

    /* ---------- 键盘 / 可达性流程 ---------- */
    const key = async (type, keyName, code, modifiers) => {
      await cdp.send('Input.dispatchKeyEvent', {
        type, key: keyName, code, windowsVirtualKeyCode: code === 'KeyK' ? 75 : code === 'KeyB' ? 66 : code === 'Tab' ? 9 : code === 'Escape' ? 27 : code === 'Enter' ? 13 : code === 'ArrowDown' ? 40 : 0,
        modifiers: modifiers || 0
      });
    };

    await navigate(BASE + 'register.html?skip=1', 1600);
    const keyboard = await evaluate(`(() => {
      document.querySelector('#f-q').focus();
      const active = document.activeElement.id;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      const pal = document.querySelector('dialog.palette');
      const palOpen = pal ? pal.open : false;
      if (pal) pal.close();
      return { focus: active, palette: palOpen };
    })()`);

    await navigate(BASE + 'index.html?skip=1', 1700);
    await evaluate('document.body.focus(); 1');
    await key('keyDown', 'Tab', 'Tab');
    await key('keyUp', 'Tab', 'Tab');
    const firstTab = await evaluate(`({ tag: document.activeElement.tagName, cls: document.activeElement.className, text: (document.activeElement.textContent || '').trim().slice(0, 12) })`);

    await key('keyDown', 'k', 'KeyK', 2);
    await key('keyUp', 'k', 'KeyK', 2);
    await sleep(250);
    const palOpen = await evaluate(`({ open: !!document.querySelector('dialog.palette')?.open, active: document.querySelector('.pal-item')?.textContent.trim().slice(0, 20) })`);
    await cdp.send('Input.insertText', { text: '登记' });
    await sleep(250);
    const palFiltered = await evaluate(`({ items: document.querySelectorAll('.pal-item').length, first: document.querySelector('.pal-item')?.textContent.replace(/\s+/g, ' ').trim() })`);
    await key('keyDown', 'Escape', 'Escape');
    await sleep(200);

    await navigate(BASE + 'chapter-03.html?skip=1', 1500);
    await evaluate('document.querySelector("[data-toc-toggle]").focus(); 1');
    await key('keyDown', 'b', 'KeyB', 2);
    await key('keyUp', 'b', 'KeyB', 2);
    await sleep(200);
    const tocHidden = await evaluate(`({ hidden: document.body.classList.contains('toc-hidden'), pressed: document.querySelector('[data-toc-toggle]').getAttribute('aria-pressed') })`);

    await navigate(BASE + 'register.html?skip=1', 1500);
    await evaluate('document.querySelector("#f-q").focus(); 1');
    await cdp.send('Input.insertText', { text: '热管理' });
    await sleep(450);
    const searchResult = await evaluate(`({ rows: document.querySelectorAll('.reg-row').length, count: document.querySelector('#reg-count').textContent, live: document.querySelector('#reg-live').textContent })`);
    await evaluate(`document.querySelector('.reg-row').click(); 1`);
    await sleep(500);
    await key('keyDown', 'Escape', 'Escape');
    await sleep(400);
    const escReturn = await evaluate(`({ open: document.querySelector('#drawer').open, focus: document.activeElement.className })`);
    runs.push({ name: 'keyboard', check: { keyboard, firstTab, palOpen, palFiltered, tocHidden, searchResult, escReturn } });

    await writeFile(path.join(OUT, 'report.json'), JSON.stringify({
      generatedAt: new Date().toISOString(),
      base: BASE,
      chrome: version.Browser,
      runs,
      consoleErrors
    }, null, 2));

    console.log(JSON.stringify({ runs: runs.map((r) => r.name), consoleErrors }, null, 2));
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
