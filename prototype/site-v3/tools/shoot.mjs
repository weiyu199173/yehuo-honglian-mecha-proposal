#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * site-v3 验收脚本：截图 + report.json。
 *
 * 前置：仓库根目录起静态服务器
 *   python3 -m http.server 8899 --bind 127.0.0.1
 * 运行：
 *   NODE_PATH=$(npm root -g) node prototype/site-v3/tools/shoot.mjs
 * 可选环境变量：
 *   BASE=http://127.0.0.1:8899/prototype/site-v3/
 *   CHROME=/opt/google/chrome/chrome
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'evidence');
const BASE = process.env.BASE || 'http://127.0.0.1:8899/prototype/site-v3/';
const CHROME = process.env.CHROME || '/opt/google/chrome/chrome';
const DPR = 1;

const PAGES = [
  'index.html', 'chapter-01.html', 'chapter-02.html', 'chapter-03.html', 'chapter-04.html',
  'chapter-05.html', 'chapter-06.html', 'chapter-07.html', 'chapter-08.html',
  'register.html', 'decisions.html', 'about.html',
  'volume-01.html', 'volume-02.html', 'volume-03.html', 'volume-04.html', 'search.html', '404.html'
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function settleLazy(page, height) {
  const h = height || await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await sleep(55);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await sleep(900);
}

async function scrollTo(page, selector, offset = 84) {
  await page.evaluate(([sel, off]) => {
    const el = document.querySelector(sel);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off);
  }, [selector, offset]);
  await sleep(700);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) {
    if (f.endsWith('.png') || f === 'report.json') fs.unlinkSync(path.join(OUT, f));
  }

  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const checks = [];
  const shots = [];
  const consoleNotes = [];

  const shoot = async (page, name, full) => {
    const file = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: file, fullPage: !!full });
    shots.push(name + '.png');
  };

  // ---------- 1. 逐页 1280 / 390 静态检查 ----------
  for (const pageName of PAGES) {
    for (const [w, h] of [[1280, 800], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR });
      const page = await ctx.newPage();
      const errors = [];
      const warnings = [];
      const requests = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
        else if (m.type() === 'warning') warnings.push(m.text());
      });
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('request', (r) => requests.push(r.url()));
      await page.goto(BASE + pageName, { waitUntil: 'load' });
      await sleep(250);
      const initial = requests.slice();
      await settleLazy(page);
      const info = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        height: document.documentElement.scrollHeight,
        h1: document.querySelectorAll('h1').length,
        images: document.images.length,
        extLinks: Array.from(document.querySelectorAll('a[href^="http"],img[src^="http"],script[src^="http"],link[href^="http"]')).length,
        plates: document.querySelectorAll('.slot-figure.is-loaded').length,
        models: document.querySelectorAll('.ya').length,
        charts: document.querySelectorAll('.chart-slot svg').length
      }));
      const external = requests.filter((u) => !u.startsWith(new URL(BASE).origin + '/'));
      const lazyFirstScreen = initial.filter((u) => /assets\/(plates|charts|assembly|b\/palette)/.test(u)).length;
      const rec = {
        page: pageName, width: w,
        overflow: info.scrollWidth - info.innerWidth,
        h1: info.h1, images: info.images, externalLinks: info.extLinks, externalRequests: external.length,
        consoleErrors: errors, consoleWarnings: [...new Set(warnings)].length,
        plates: info.plates, models: info.models, charts: info.charts,
        lazyFirstScreen, height: info.height
      };
      if (warnings.length) consoleNotes.push({ page: pageName, width: w, sample: [...new Set(warnings)].slice(0, 2) });
      checks.push(rec);
      await ctx.close();
    }
  }

  // ---------- 2. 桌面关键画面 ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: DPR });
  const page = await ctx.newPage();
  const err = [];
  page.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  page.on('pageerror', (e) => err.push(e.message));
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = 'html{scroll-behavior:auto!important}';
      document.head.appendChild(s);
    });
  });

  await page.goto(BASE + 'index.html?skip=1', { waitUntil: 'load' });
  await sleep(1500);
  await shoot(page, '01-home-hero');
  await scrollTo(page, '#assembly', 70);
  await sleep(1400);
  await shoot(page, '02-home-assembly');

  await page.goto(BASE + 'chapter-01.html', { waitUntil: 'load' });
  await sleep(500);
  await shoot(page, '03-ch01-top');
  await scrollTo(page, '.slot-figure');
  await sleep(700);
  await shoot(page, '04-ch01-plate');
  await scrollTo(page, '.slot-3d');
  await sleep(900);
  await shoot(page, '05-ch01-model');
  await scrollTo(page, '[data-chart="mass"]');
  await sleep(1000);
  await shoot(page, '06-ch01-chart');

  await page.goto(BASE + 'chapter-02.html', { waitUntil: 'load' });
  await sleep(500);
  await shoot(page, '07-ch02-top');
  await scrollTo(page, '[data-chart="cost"]');
  await sleep(1100);
  await shoot(page, '08-ch02-charts');
  await scrollTo(page, '[data-chart="risk"]');
  await sleep(900);
  await shoot(page, '09-ch02-risk');

  await page.goto(BASE + 'chapter-05.html', { waitUntil: 'load' });
  await scrollTo(page, '#fig-dbd', 70);
  await shoot(page, '10-ch05-figure');
  await page.goto(BASE + 'chapter-07.html', { waitUntil: 'load' });
  await scrollTo(page, '#fig-three-layer', 70);
  await shoot(page, '11-ch07-figure');
  await page.goto(BASE + 'chapter-08.html', { waitUntil: 'load' });
  await scrollTo(page, '.steps', 70);
  await shoot(page, '12-ch08-steps');

  await page.goto(BASE + 'register.html', { waitUntil: 'load' });
  await sleep(400);
  await shoot(page, '13-register');
  await page.keyboard.press('Control+k');
  await sleep(700);
  await page.keyboard.type('章');
  await sleep(300);
  await shoot(page, '14-palette');
  const paletteState = await page.evaluate(() => {
    const d = document.querySelector('.palette');
    return d && d.open ? { open: true, items: document.querySelectorAll('.pal-item').length, focus: document.activeElement.tagName } : { open: false };
  });
  await page.keyboard.press('Escape');
  await sleep(250);
  const paletteClosed = await page.evaluate(() => {
    const d = document.querySelector('.palette');
    return !d || !d.open;
  });

  // 登记抽屉 / 深链（1280）
  await page.goto(BASE + 'register.html#tbd-pwr-01', { waitUntil: 'load' });
  await sleep(1700);
  const deepDesktop = await page.evaluate(() => {
    const d = document.querySelector('#drawer');
    return {
      hash: location.hash,
      open: !!d && d.open,
      isOpen: !!d && d.classList.contains('is-open'),
      visible: !!d && getComputedStyle(d).visibility === 'visible',
      active: (document.querySelector('.reg-row.is-active') || {}).dataset
        ? document.querySelector('.reg-row.is-active').dataset.id : null
    };
  });
  await shoot(page, '36-register-deeplink');
  await page.keyboard.press('Escape');
  await sleep(500);
  const drawerClosed = await page.evaluate(() => {
    const d = document.querySelector('#drawer');
    return { open: !!d && d.open, isOpen: !!d && d.classList.contains('is-open'), visible: !!d && getComputedStyle(d).visibility === 'visible' };
  });
  await page.goto(BASE + 'register.html', { waitUntil: 'load' });
  await sleep(800);
  await page.click('.reg-row');
  await sleep(700);
  const drawerDesktop = await page.evaluate(() => {
    const d = document.querySelector('#drawer');
    const r = d.getBoundingClientRect();
    return {
      open: d.open,
      visible: getComputedStyle(d).visibility === 'visible',
      transform: getComputedStyle(d).transform,
      inViewport: r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0,
      width: Math.round(r.width)
    };
  });
  await shoot(page, '37-register-drawer');

  await page.goto(BASE + 'decisions.html', { waitUntil: 'load' });
  await sleep(400);
  await shoot(page, '15-decisions');
  await page.evaluate(() => { const el = document.querySelector('#risk-list'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); });
  await sleep(500);
  await shoot(page, '16-decisions-risk');
  await page.goto(BASE + 'volume-02.html', { waitUntil: 'load' });
  await shoot(page, '17-volume-02');
  await page.goto(BASE + 'volume-03.html', { waitUntil: 'load' });
  await shoot(page, '18-volume-03');
  await page.goto(BASE + 'search.html', { waitUntil: 'load' });
  await sleep(500);
  await shoot(page, '19-search');
  await page.goto(BASE + '404.html', { waitUntil: 'load' });
  await shoot(page, '20-404');

  // 键盘：章页 Ctrl+B 收栏 + 整机方向键
  await page.goto(BASE + 'chapter-03.html', { waitUntil: 'load' });
  await sleep(400);
  const beforeB = await page.evaluate(() => document.body.classList.contains('toc-hidden'));
  await page.keyboard.press('Control+b');
  await sleep(450);
  const afterB = await page.evaluate(() => document.body.classList.contains('toc-hidden'));
  await scrollTo(page, '.slot-3d');
  await sleep(800);
  const tf0 = await page.evaluate(() => document.querySelector('.ya-asm').style.transform);
  await page.evaluate(() => document.querySelector('.ya-stage').focus());
  await page.keyboard.press('ArrowRight');
  await sleep(300);
  const tf1 = await page.evaluate(() => document.querySelector('.ya-asm').style.transform);
  const kb = { ctxBefore: beforeB, ctxAfter: afterB, modelTransformChanged: tf0 !== tf1 };
  await page.goto(BASE + 'chapter-01.html', { waitUntil: 'load' });
  await scrollTo(page, '[data-chart="mass"]');
  await sleep(900);
  const a11y = await page.evaluate(() => {
    const plateLink = document.querySelector('.slot-actions a');
    const chart = document.querySelector('.chart-slot .yh-chart');
    return {
      plateLinkTabIndex: plateLink ? plateLink.tabIndex : null,
      chartRole: chart ? chart.getAttribute('role') : null,
      chartLabel: chart ? (chart.getAttribute('aria-label') || '').slice(0, 40) : null,
      skipTarget: (document.querySelector('.skip') || {}).getAttribute ? document.querySelector('.skip').getAttribute('href') : null
    };
  });
  await page.goto(BASE + 'index.html?skip=1', { waitUntil: 'load' });
  await sleep(400);
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => {
    const el = document.activeElement;
    return { tag: el.tagName, cls: el.className, href: el.getAttribute('href') };
  });
  await page.goto(BASE + 'chapter-03.html', { waitUntil: 'load' });
  await sleep(400);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await sleep(500);
  const chapterSkip = await page.evaluate(() => ({
    hash: location.hash,
    target: !!document.querySelector('#article'),
    focusId: document.activeElement.id,
    skipHref: (document.querySelector('.skip') || {}).getAttribute ? document.querySelector('.skip').getAttribute('href') : null
  }));
  await shoot(page, '39-chapter-skip');
  await ctx.close();

  // ---------- 3. reduced-motion ----------
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: DPR });
  const rpage = await rctx.newPage();
  const rerr = [];
  rpage.on('console', (m) => { if (m.type() === 'error') rerr.push(m.text()); });
  rpage.on('pageerror', (e) => rerr.push(e.message));
  await rpage.goto(BASE + 'index.html', { waitUntil: 'load' });
  await sleep(700);
  const reduced = await rpage.evaluate(() => {
    const st = window.AT && AT.state ? AT.state() : {};
    return {
      matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
      stateReduced: !!st.reduced,
      loaderGone: !document.querySelector('#loader'),
      revealIn: document.querySelectorAll('.reveal.is-in').length,
      revealTotal: document.querySelectorAll('.reveal').length
    };
  });
  await shoot(rpage, '21-reduced-motion');
  await rpage.goto(BASE + 'register.html#tbd-pwr-01', { waitUntil: 'load' });
  await sleep(1700);
  const reducedDrawer = await rpage.evaluate(() => {
    const d = document.querySelector('#drawer');
    return {
      hash: location.hash,
      open: !!d && d.open,
      visible: !!d && getComputedStyle(d).visibility === 'visible',
      isOpen: !!d && d.classList.contains('is-open')
    };
  });
  await rctx.close();

  // ---------- 4. no-gl ----------
  const nBrowser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-webgl', '--disable-webgl2'] });
  const nctx = await nBrowser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: DPR });
  const npage = await nctx.newPage();
  const nerr = [];
  npage.on('console', (m) => { if (m.type() === 'error') nerr.push(m.text()); });
  npage.on('pageerror', (e) => nerr.push(e.message));
  await npage.goto(BASE + 'index.html', { waitUntil: 'load' });
  await sleep(4600);
  const nogl = await npage.evaluate(() => {
    const st = window.AT && AT.state ? AT.state() : {};
    const canvas = document.querySelector('.stage canvas');
    return {
      stateNoWebGL: !!st.noWebGL,
      rootClass: document.documentElement.classList.contains('no-webgl'),
      canvasHidden: !canvas || getComputedStyle(canvas).display === 'none',
      poster: !!document.querySelector('.stage-poster'),
      loaderGone: !document.querySelector('#loader')
    };
  });
  await shoot(npage, '22-no-gl');
  await nctx.close();
  await nBrowser.close();

  // ---------- 5. 移动端画面 ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  const merr = [];
  mp.on('console', (m) => { if (m.type() === 'error') merr.push(m.text()); });
  mp.on('pageerror', (e) => merr.push(e.message));
  await mp.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = 'html{scroll-behavior:auto!important}';
      document.head.appendChild(s);
    });
  });
  await mp.goto(BASE + 'index.html?skip=1', { waitUntil: 'load' });
  await sleep(900);
  await shoot(mp, '23-m-home');
  await scrollTo(mp, '#assembly', 60);
  await sleep(1200);
  await shoot(mp, '24-m-home-assembly');
  await mp.goto(BASE + 'chapter-02.html', { waitUntil: 'load' });
  await sleep(400);
  await shoot(mp, '25-m-ch02-top');
  await scrollTo(mp, '.slot-figure', 60);
  await sleep(900);
  await shoot(mp, '26-m-ch02-plate');
  await scrollTo(mp, '.slot-3d', 60);
  await sleep(1000);
  await shoot(mp, '27-m-ch02-model');
  await scrollTo(mp, '[data-chart="risk"]', 60);
  await sleep(1100);
  await shoot(mp, '28-m-ch02-chart');
  await mp.goto(BASE + 'chapter-05.html', { waitUntil: 'load' });
  await scrollTo(mp, '#fig-dbd', 60);
  await shoot(mp, '29-m-ch05-figure');
  await mp.goto(BASE + 'chapter-08.html', { waitUntil: 'load' });
  await scrollTo(mp, '.steps', 60);
  await shoot(mp, '30-m-ch08-steps');
  await mp.goto(BASE + 'register.html', { waitUntil: 'load' });
  await sleep(300);
  await shoot(mp, '31-m-register');
  await mp.goto(BASE + 'register.html#tbd-aero-03', { waitUntil: 'load' });
  await sleep(1700);
  const deepMobile = await mp.evaluate(() => {
    const d = document.querySelector('#drawer');
    const r = d ? d.getBoundingClientRect() : null;
    return {
      hash: location.hash,
      open: !!d && d.open,
      isOpen: !!d && d.classList.contains('is-open'),
      visible: !!d && getComputedStyle(d).visibility === 'visible',
      active: (document.querySelector('.reg-row.is-active') || {}).dataset
        ? document.querySelector('.reg-row.is-active').dataset.id : null,
      inViewport: !!r && r.top < window.innerHeight && r.bottom > 0
    };
  });
  await shoot(mp, '38-m-register-deeplink');
  await mp.goto(BASE + 'decisions.html', { waitUntil: 'load' });
  await sleep(300);
  await shoot(mp, '32-m-decisions');
  await mp.goto(BASE + 'volume-02.html', { waitUntil: 'load' });
  await shoot(mp, '33-m-volume-02');
  await mp.goto(BASE + 'search.html', { waitUntil: 'load' });
  await sleep(400);
  await shoot(mp, '34-m-search');
  await mp.goto(BASE + '404.html', { waitUntil: 'load' });
  await shoot(mp, '35-m-404');
  await mctx.close();
  await browser.close();

  // ---------- 6. 预算 ----------
  let budget = null;
  const bp = path.join(OUT, 'budget.json');
  if (fs.existsSync(bp)) budget = JSON.parse(fs.readFileSync(bp, 'utf8'));

  const allChecks = checks.concat([]);
  const overflowFail = allChecks.filter((c) => c.overflow > 0);
  const consoleFail = allChecks.filter((c) => c.consoleErrors.length);
  const externalFail = allChecks.filter((c) => c.externalRequests || c.externalLinks);
  const budgetFail = budget ? budget.pages.filter((p) => p.over) : [];
  const repairs = { drawerDesktop, drawerClosed, deepDesktop, deepMobile, chapterSkip, reducedDrawer };
  const repairFailures = [
    !drawerDesktop.open || !drawerDesktop.visible || !drawerDesktop.inViewport || drawerDesktop.transform !== 'none' ? 'drawer-1280' : '',
    drawerClosed.open || drawerClosed.visible ? 'drawer-close' : '',
    deepDesktop.hash !== '#tbd-pwr-01' || !deepDesktop.visible || deepDesktop.active !== 'TBD-PWR-01' ? 'deep-tbd-pwr-01' : '',
    deepMobile.hash !== '#tbd-aero-03' || !deepMobile.visible || deepMobile.active !== 'TBD-AERO-03' ? 'deep-tbd-aero-03' : '',
    chapterSkip.hash !== '#article' || chapterSkip.focusId !== 'article' ? 'chapter-skip' : '',
    !reducedDrawer.open || !reducedDrawer.visible ? 'reduced-drawer' : ''
  ].filter(Boolean);
  const summary = {
    pages: PAGES.length,
    viewports: [1280, 390],
    checks: allChecks.length,
    overflowFailures: overflowFail.length,
    consoleFailures: consoleFail.length,
    externalFailures: externalFail.length,
    budgetFailures: budgetFail.length,
    repairFailures,
    screenshots: shots.length,
    keyboard: kb,
    a11y,
    firstFocus,
    palette: { ...paletteState, closed: paletteClosed },
    reducedMotion: reduced,
    noWebGL: nogl,
    repairs
  };
  const report = {
    generatedAt: new Date().toISOString(),
    base: BASE,
    site: 'prototype/site-v3',
    summary,
    budget,
    checks,
    keyboard: kb,
    a11y,
    firstFocus,
    palette: { ...paletteState, closed: paletteClosed },
    reducedMotion: reduced,
    noWebGL: nogl,
    repairs,
    consoleErrors: { desktop: err, reduced: rerr, noGL: nerr, mobile: merr },
    consoleWarnings: consoleNotes,
    screenshots: shots
  };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (overflowFail.length || consoleFail.length || externalFail.length || (budget && budgetFail.length) || repairFailures.length) {
    process.exitCode = 1;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
