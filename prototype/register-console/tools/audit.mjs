/* 登记控制台 · 巡检与截图脚本
   用法：
     1) 在 prototype/register-console/ 起静态服务器：python3 -m http.server 8931
     2) 任意目录安装依赖：npm i puppeteer-core
     3) node tools/audit.mjs
   环境变量（可选）：
     BASE              站点根，默认 http://127.0.0.1:8931/
     CHROME            Chrome 可执行文件，默认 /opt/google/chrome/chrome
     PUPPETEER_MODULE  已安装 puppeteer-core 的入口文件（本目录未装依赖时用）
   输出：evidence/*.png 与 evidence/report.json；全部通过时退出码 0。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const puppeteer = (await import(process.env.PUPPETEER_MODULE || 'puppeteer-core')).default;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.BASE || 'http://127.0.0.1:8931/').replace(/\/?$/, '/');
const EV = path.resolve(HERE, '..', 'evidence');
fs.mkdirSync(EV, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/opt/google/chrome/chrome',
  headless: 'shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--hide-scrollbars'],
});

const results = [];
const fail = (n, d) => results.push({ name: n, pass: false, detail: d });
const pass = (n, d) => results.push({ name: n, pass: true, detail: d });

async function newPage(w, h, opts = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: opts.dpr || 1 });
  const errors = [];
  const external = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) external.push(u); });
  return { page, errors, external };
}

/* ---------- 1280 ---------- */
{
  const { page, errors, external } = await newPage(1280, 900);
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 350));

  const info = await page.evaluate(() => ({
    rows: document.querySelectorAll('#rows tr').length,
    total: document.getElementById('stTotal').textContent,
    p0: document.getElementById('stP0').textContent,
    groups: document.querySelectorAll('#railList .rail-item').length,
    count: document.getElementById('count').textContent.replace(/\s+/g, ' ').trim(),
    scrollW: document.documentElement.scrollWidth,
    h1: document.querySelector('h1').textContent,
    tableH: document.getElementById('tablewrap').getBoundingClientRect().height,
  }));
  if (info.rows === 50 && info.total === '418' && info.groups === 34) pass('1280 首屏渲染', JSON.stringify(info));
  else fail('1280 首屏渲染', JSON.stringify(info));
  if (info.scrollW <= 1280) pass('1280 无横向溢出', 'scrollWidth=' + info.scrollW);
  else fail('1280 无横向溢出', 'scrollWidth=' + info.scrollW);

  await page.screenshot({ path: EV + '/1280-overview.png' });

  /* 筛选：?g=PWR&p=P0 */
  await page.goto(BASE + 'index.html?g=PWR&p=P0', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 250));
  const f = await page.evaluate(() => ({
    rows: document.querySelectorAll('#rows tr').length,
    count: document.getElementById('count').textContent.replace(/\s+/g, ' ').trim(),
    chip: document.getElementById('fP0').getAttribute('aria-pressed'),
    selG: document.getElementById('fGroup').value,
    selP: document.getElementById('fPrio').value,
    railCur: document.querySelector('#railList .rail-item[aria-current="true"]')?.dataset.g,
    url: location.search,
    allP0: [...document.querySelectorAll('#rows .badge-prio')].every(b => b.textContent === 'P0'),
    allPWR: [...document.querySelectorAll('#rows tr')].every(t => t.dataset.id.includes('PWR')),
  }));
  if (f.chip === 'true' && f.selG === 'PWR' && f.selP === 'P0' && f.railCur === 'PWR' && f.allP0 && f.allPWR)
    pass('筛选联动（URL→chip/select/分组轨/行）', JSON.stringify(f));
  else fail('筛选联动（URL→chip/select/分组轨/行）', JSON.stringify(f));
  await page.screenshot({ path: EV + '/1280-filtered.png' });

  /* 搜索 + 高亮 */
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle0' });
  await page.click('#q');
  await page.keyboard.type('热管理');
  await new Promise(r => setTimeout(r, 320));
  const s = await page.evaluate(() => ({
    count: document.getElementById('count').textContent.replace(/\s+/g, ' ').trim(),
    marks: document.querySelectorAll('#rows mark').length,
    url: decodeURIComponent(location.search),
    rows: document.querySelectorAll('#rows tr').length,
  }));
  if (s.marks > 0 && s.url.includes('q=热管理')) pass('搜索命中与高亮', JSON.stringify(s));
  else fail('搜索命中与高亮', JSON.stringify(s));
  await page.screenshot({ path: EV + '/1280-search.png' });

  /* 键盘：/ → ↓ → Enter → Esc */
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle0' });
  await page.keyboard.press('/');
  const k1 = await page.evaluate(() => document.activeElement.id);
  await page.keyboard.press('ArrowDown');
  const k2 = await page.evaluate(() => document.activeElement.className + '|' + document.activeElement.dataset.open);
  await page.keyboard.press('Enter');
  await new Promise(r => setTimeout(r, 400));
  const k3 = await page.evaluate(() => ({
    open: document.getElementById('drawer').classList.contains('is-open'),
    hash: location.hash,
    focus: document.activeElement.id,
    title: document.getElementById('dTitle').textContent.slice(0, 12),
  }));
  await page.screenshot({ path: EV + '/1280-drawer.png' });
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 400));
  const k4 = await page.evaluate(() => ({
    open: document.getElementById('drawer').classList.contains('is-open'),
    hash: location.hash,
    focus: document.activeElement.dataset.open || document.activeElement.id,
  }));
  if (k1 === 'q' && k2.startsWith('idlink') && k3.open && k3.focus === 'dTitle' && !k4.open && !k4.hash)
    pass('键盘全链路 / ↓ Enter Esc', JSON.stringify({ k1, k2, k3, k4 }));
  else fail('键盘全链路 / ↓ Enter Esc', JSON.stringify({ k1, k2, k3, k4 }));

  /* 焦点陷阱 + inert 复位 */
  await page.goto(BASE + 'index.html#tbd-pwr-14', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 350));
  const trapStart = await page.evaluate(() => ({
    modal: document.getElementById('drawer').getAttribute('aria-modal'),
    mainInert: document.querySelector('main').hasAttribute('inert'),
  }));
  let stayIn = true;
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    const inDrawer = await page.evaluate(() => document.getElementById('drawer').contains(document.activeElement));
    if (!inDrawer) stayIn = false;
  }
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));
  const afterClose = await page.evaluate(() => ({
    mainInert: document.querySelector('main').hasAttribute('inert'),
    canClick: !!document.getElementById('railList').offsetParent,
  }));
  if (stayIn && trapStart.modal === 'true' && trapStart.mainInert && !afterClose.mainInert)
    pass('模态焦点陷阱与 inert 复位', JSON.stringify({ trapStart, stayIn, afterClose }));
  else fail('模态焦点陷阱与 inert 复位', JSON.stringify({ trapStart, stayIn, afterClose }));

  /* 结构：单一 h1 / 地标 / 导航当前页 */
  const sem = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    landmarks: ['header', 'main', 'nav', 'footer', 'aside'].map(t => [t, document.querySelectorAll(t).length]),
    current: document.querySelector('.topnav [aria-current="page"]')?.textContent,
  }));
  if (sem.h1 === 1 && sem.current === '登记项') pass('语义结构（h1/地标/当前页）', JSON.stringify(sem));
  else fail('语义结构（h1/地标/当前页）', JSON.stringify(sem));

  /* 深链直达 */
  await page.goto(BASE + 'index.html#tbd-pwr-01', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 350));
  const dl = await page.evaluate(() => ({
    open: document.getElementById('drawer').classList.contains('is-open'),
    ident: document.getElementById('dIdent').textContent,
    active: !!document.querySelector('#rows tr.is-active'),
    norm: location.hash,
  }));
  await page.screenshot({ path: EV + '/1280-deeplink.png' });
  if (dl.open && dl.ident === 'TBD-PWR-01' && dl.active) pass('深链 #tbd-pwr-01 直达并展开', JSON.stringify(dl));
  else fail('深链 #tbd-pwr-01 直达并展开', JSON.stringify(dl));

  /* 整页刷新式深链（跨文档导航）：验证启动时也能直达 */
  await page.goto(BASE + 'index.html?refresh=1#tbd-pwr-55', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 400));
  const rl = await page.evaluate(() => ({
    open: document.getElementById('drawer').classList.contains('is-open'),
    ident: document.getElementById('dIdent').textContent,
    active: !!document.querySelector('#rows tr.is-active'),
    page: window.REG_CONSOLE.state.page,
  }));
  if (rl.open && rl.ident === 'TBD-PWR-55' && rl.active) pass('刷新式深链直达（启动路径）', JSON.stringify(rl));
  else fail('刷新式深链直达（启动路径）', JSON.stringify(rl));

  /* 空态 */
  await page.goto(BASE + 'index.html?q=zzzz-no-hit', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 280));
  const em = await page.evaluate(() => ({
    empty: !document.getElementById('empty').hidden,
    acts: document.querySelectorAll('#empty .empty-acts button').length,
    table: document.getElementById('tablewrap').hidden,
  }));
  if (em.empty && em.acts === 3) pass('空态三出口', JSON.stringify(em));
  else fail('空态三出口', JSON.stringify(em));
  await page.screenshot({ path: EV + '/1280-empty.png' });

  /* 分页 */
  await page.goto(BASE + 'index.html?pg=3', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 220));
  const pg = await page.evaluate(() => ({
    rows: document.querySelectorAll('#rows tr').length,
    count: document.getElementById('count').textContent.replace(/\s+/g, ' ').trim(),
    cur: document.querySelector('.pg-num[aria-current="page"]')?.textContent,
  }));
  if (pg.rows === 50 && pg.cur === '3') pass('分页第 3 页', JSON.stringify(pg));
  else fail('分页第 3 页', JSON.stringify(pg));

  /* 对比度抽样 */
  const contrast = await page.evaluate(() => {
    const lum = c => {
      const [r, g, b] = c;
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const parse = s => s.match(/\d+/g).slice(0, 3).map(Number);
    const bg = parse(getComputedStyle(document.body).backgroundColor || 'rgb(6,7,10)');
    const out = [];
    document.querySelectorAll('.c-text, .c-cat, .c-src, .count, .list-title, .rail-item b, .stat span').forEach(el => {
      const sel = el.className || el.tagName;
      const fg = parse(getComputedStyle(el).color);
      const L1 = lum(fg), L2 = lum(bg);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      out.push([sel, +ratio.toFixed(2)]);
    });
    return out;
  });
  const low = contrast.filter(([, r]) => r < 4.5);
  if (low.length === 0) pass('文本对比度 ≥4.5:1', JSON.stringify(contrast.slice(0, 6)));
  else fail('文本对比度 ≥4.5:1', JSON.stringify(low));

  if (errors.length === 0) pass('1280 控制台无报错', '');
  else fail('1280 控制台无报错', errors.join(' | '));
  if (external.length === 0) pass('1280 零外部请求', '');
  else fail('1280 零外部请求', external.join(' | '));

  await page.close();
}

/* ---------- 390 ---------- */
{
  const { page, errors, external } = await newPage(390, 844, { dpr: 2 });
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 350));
  const m = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    cards: document.querySelectorAll('#rows tr').length,
    railScroll: document.getElementById('rail').scrollWidth > document.getElementById('rail').clientWidth,
    toggleShown: getComputedStyle(document.getElementById('ftoggle')).display,
  }));
  if (m.scrollW === 390) pass('390 无横向溢出', JSON.stringify(m));
  else fail('390 无横向溢出', JSON.stringify(m));
  await page.screenshot({ path: EV + '/390-overview.png' });

  await page.click('#ftoggle');
  await new Promise(r => setTimeout(r, 400));
  const sh = await page.evaluate(() => ({
    open: document.getElementById('fpanel').classList.contains('is-open'),
    expanded: document.getElementById('ftoggle').getAttribute('aria-expanded'),
    locked: document.body.classList.contains('is-locked'),
    rect: document.getElementById('fpanel').getBoundingClientRect().width,
  }));
  if (sh.open && sh.expanded === 'true' && sh.locked && sh.rect === 390) pass('390 筛选 sheet 打开', JSON.stringify(sh));
  else fail('390 筛选 sheet 打开', JSON.stringify(sh));
  await page.screenshot({ path: EV + '/390-sheet.png' });

  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 400));
  const sh2 = await page.evaluate(() => ({
    open: document.getElementById('fpanel').classList.contains('is-open'),
    focus: document.activeElement.id,
  }));
  if (!sh2.open && sh2.focus === 'ftoggle') pass('390 sheet Esc 关闭并回焦', JSON.stringify(sh2));
  else fail('390 sheet Esc 关闭并回焦', JSON.stringify(sh2));

  await page.click('#rows .idlink');
  await new Promise(r => setTimeout(r, 420));
  const dr = await page.evaluate(() => {
    const d = document.getElementById('drawer').getBoundingClientRect();
    return { open: document.getElementById('drawer').classList.contains('is-open'), w: Math.round(d.width), bottom: Math.round(d.bottom), vh: innerHeight };
  });
  if (dr.open && dr.w === 390 && dr.bottom === dr.vh) pass('390 详情底部 sheet', JSON.stringify(dr));
  else fail('390 详情底部 sheet', JSON.stringify(dr));
  await page.screenshot({ path: EV + '/390-drawer.png' });

  await page.goto(BASE + 'index.html?g=HMI&p=P0', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: EV + '/390-filtered.png' });

  /* 触控目标 */
  const tap = await page.evaluate(() => {
    const small = [];
    document.querySelectorAll('#rows .idlink, .rail-item, .pg-btn, #ftoggle, #fP0').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width && (r.height < 44 || r.width < 44)) small.push([el.className || el.id, Math.round(r.width), Math.round(r.height)]);
    });
    return small;
  });
  if (tap.length === 0) pass('390 触控目标 ≥44px', 'ok');
  else fail('390 触控目标 ≥44px', JSON.stringify(tap.slice(0, 6)));

  if (errors.length === 0) pass('390 控制台无报错', '');
  else fail('390 控制台无报错', errors.join(' | '));
  if (external.length === 0) pass('390 零外部请求', '');
  else fail('390 零外部请求', external.join(' | '));

  await page.close();
}

await browser.close();
const bad = results.filter(r => !r.pass);
console.log(JSON.stringify({ total: results.length, failed: bad.length, results }, null, 1));
fs.writeFileSync(EV + '/report.json', JSON.stringify({ at: new Date().toISOString(), base: BASE, total: results.length, failed: bad.length, results }, null, 1));
process.exit(bad.length ? 1 : 0);
