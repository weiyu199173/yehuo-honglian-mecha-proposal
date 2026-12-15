
(() => {
  'use strict';

  const AT = (window.AT = window.AT || {});
  const DATA = window.YHHL || {};
  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const $ = (sel, el = doc) => el.querySelector(sel);
  const $$ = (sel, el = doc) => Array.from(el.querySelectorAll(sel));
  const params = new URLSearchParams(location.search);
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowMQ = window.matchMedia('(max-width: 1024px)');
  const page = body.dataset.page || 'home';
  let reduced = reducedMQ.matches || root.classList.contains('reduce-motion');

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {  }
    },
    clear() {
      try {
        ['yhhl.read', 'yhhl.review', 'yhhl.seen', 'yhhl.wipe'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {  }
    }
  };

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  

  let toastEl = null;
  let toastTimer = 0;
  function toast(message) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = doc.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  

  let revealObserver = null;
  let overlayActive = false;
  let overlayTimer = 0;
  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = Number(entry.target.dataset.delay || 0);
          setTimeout(() => entry.target.classList.add('is-in'), delay);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => revealObserver.observe(el));
  }
  function revealAll() {
    $$('.reveal').forEach((el) => el.classList.add('is-in'));
  }

  function initCursor() {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    const ring = $('#cursor-ring');
    const dot = $('#cursor-dot');
    const label = $('#cursor-label');
    if (!ring || !dot) return;
    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    let rx = x, ry = y;
    let visible = false;
    const isInteractive = (el) => el && el.closest('a, button, input, select, [data-cursor], .reg-row, .dec-row, .group-btn');

    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      if (!visible) {
        visible = true;
        body.classList.add('has-cursor');
        rx = x; ry = y;
      }
      const hit = isInteractive(e.target);
      ring.classList.toggle('is-active', !!hit);
      if (label) label.textContent = (hit && hit.dataset && hit.dataset.cursor) || (hit ? 'open' : '');
    }, { passive: true });

    window.addEventListener('pointerdown', () => ring.classList.add('is-press'), { passive: true });
    window.addEventListener('pointerup', () => ring.classList.remove('is-press'), { passive: true });
    doc.addEventListener('mouseleave', () => {
      visible = false;
      body.classList.remove('has-cursor');
    });

    const loop = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  let slotsLoading = false;
  function initSlotLoader() {
    const slots = $$('[data-slot], [data-chart]');
    if (!slots.length || window.YHHLSlots) return;
    const load = () => {
      if (slotsLoading) return;
      slotsLoading = true;
      if (!doc.querySelector('link[data-viewer]')) {
        const css = doc.createElement('link');
        css.rel = 'stylesheet';
        css.href = 'assets/viewer.css';
        css.dataset.viewer = '1';
        doc.head.appendChild(css);
      }
      const script = doc.createElement('script');
      script.src = 'assets/viewer.js';
      script.defer = true;
      script.onload = () => window.YHHLSlots && window.YHHLSlots.init();
      body.appendChild(script);
    };
    if (!('IntersectionObserver' in window)) { load(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { load(); io.disconnect(); }
    }, { rootMargin: '160px 0px' });
    slots.forEach((slot) => io.observe(slot));
  }

  function initScrollUI() {
    const bar = $('#read-bar');
    const ring = $('#ring-fill');
    const pct = $('#ring-pct');
    const sideFill = $('#side-fill');
    const sideVal = $('#side-val');
    let raf = 0;

    const update = () => {
      raf = 0;
      const max = doc.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (ring) ring.style.strokeDashoffset = String(110 - 110 * p);
      if (pct) pct.textContent = Math.round(p * 100) + '%';
      const ringEl = $('#ring');
      if (ringEl) ringEl.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      if (sideFill) sideFill.style.width = Math.round(p * 100) + '%';
      if (sideVal) sideVal.textContent = Math.round(p * 100) + '%';
      if (AT.scene) AT.scene.setProgress(p);
    };

    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  function initShotObserver() {
    const sections = $$('[data-shot]');
    if (!sections.length || !AT.scene) return;
    if (!('IntersectionObserver' in window) || reduced) {
      sections.forEach((s) => AT.scene.setShot(Number(s.dataset.shot), true));
      return;
    }
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target, entry.intersectionRatio));
      let best = null;
      let bestRatio = 0;
      seen.forEach((ratio, el) => {
        if (ratio > bestRatio) { bestRatio = ratio; best = el; }
      });
      if (best && bestRatio > 0.25 && !overlayActive) {
        AT.scene.setShot(Number(best.dataset.shot));
      }
    }, { threshold: [0.2, 0.4, 0.6, 0.8] });
    sections.forEach((s) => io.observe(s));
  }

  

  function initTransitions() {
    const curtain = $('#wipe');
    if (!curtain) return;
    if (!reduced && store.get('yhhl.wipe', false)) {
      store.set('yhhl.wipe', false);
      curtain.classList.add('is-out');
      setTimeout(() => curtain.classList.remove('is-out'), 560);
    }
    $$('a[data-nav]').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank') return;
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#')) return;
        e.preventDefault();
        if (reduced || !AT.scene || AT.scene.reduced) {
          location.href = href;
          return;
        }
        store.set('yhhl.wipe', true);
        curtain.classList.add('is-in');
        setTimeout(() => { location.href = href; }, 430);
      });
    });
  }

  

  
  let overlayBoot = null;
  function initOverlays() {
    if (!$('[data-menu]') && !$('[data-cmd]')) return;
    const ensure = () => {
      if (AT.openPalette && AT.openMenu) return Promise.resolve();
      if (!overlayBoot) {
        overlayBoot = Promise.all([
          new Promise((resolve) => {
            if (doc.querySelector('link[data-palette]')) { resolve(); return; }
            const l = doc.createElement('link');
            l.rel = 'stylesheet';
            l.href = 'assets/b/palette.css';
            l.dataset.palette = '1';
            l.onload = () => resolve();
            l.onerror = () => resolve();
            doc.head.appendChild(l);
          }),
          new Promise((resolve, reject) => {
            const s = doc.createElement('script');
            s.src = 'assets/b/palette.js';
            s.defer = true;
            s.onload = () => {
              if (AT.bootOverlays) AT.bootOverlays();
              resolve();
            };
            s.onerror = () => reject(new Error('palette'));
            body.appendChild(s);
          })
        ]);
      }
      return overlayBoot;
    };
    $$('[data-menu]').forEach((btn) => btn.addEventListener('click', async () => {
      try { await ensure(); AT.openMenu && AT.openMenu(); } catch (e) {  }
    }));
    doc.addEventListener('keydown', async (e) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlash = e.key === '/' && !/input|textarea|select/i.test((e.target.tagName || ''));
      if (!isCmdK && !isSlash) return;
      e.preventDefault();
      try { await ensure(); AT.openPalette && AT.openPalette(); } catch (err) {  }
    });
  }

    function initLoader(){}
  function initShots(){}
  function initVolumeIndex(){}
  function initChapter(){}
  function initRegister(){}
  function initDecisions(){}
  function initAbout(){}


  function initAbout() {
    if (page !== 'about') return;
    const meta = DATA.meta || {};
    const counts = meta.counts || {};
    $$('[data-count]').forEach((el) => {
      const key = el.dataset.count;
      if (counts[key] != null) el.textContent = String(counts[key]).padStart(2, '0');
    });
    const verBox = $('#ver-list');
    if (verBox && DATA.iterations) {
      verBox.innerHTML = DATA.iterations.slice().reverse().map((v) => `
        <div class="ver">
          <span class="v">${esc(v.version)}</span>
          <span class="d">${esc(v.date)}</span>
          <span class="n">${esc(v.note)}</span>
          <span class="s">${esc(v.sign || '—')}</span>
        </div>`).join('');
    }
    const reset = $('#reset-read');
    reset && reset.addEventListener('click', () => {
      if (!window.confirm('清空本机的阅读位置与模式设置？此操作不可撤销，且只影响当前浏览器。')) return;
      store.clear();
      toast('已清空本机记录');
      reset.setAttribute('aria-pressed', 'true');
    });
    const saved = store.get('yhhl.read', null);
    const stateEl = $('#read-state');
    if (stateEl) {
      stateEl.textContent = saved && saved.url
        ? `已记录：${saved.url} · ${saved.y}px`
        : '暂无记录';
    }
  }

  

  function boot() {
    initLoader();
    initReveal();
    initSlotLoader();
    initCursor();
    initScrollUI();
    initShotObserver();
    initTransitions();
    initShots();
    initVolumeIndex();
    initOverlays();
    initChapter();
    initRegister();
    initDecisions();
    initAbout();

    // 顶栏当前页
    const here = location.pathname.split('/').pop() || 'index.html';
    $$('.topnav a, .tabbar a, .menu-list a').forEach((a) => {
      const href = (a.getAttribute('href') || '').split('?')[0].split('#')[0];
      if (href && href === here) a.setAttribute('aria-current', 'page');
    });

    if (reducedMQ.addEventListener) {
      reducedMQ.addEventListener('change', (e) => {
        reduced = e.matches;
        root.classList.toggle('reduce-motion', e.matches);
      });
    }

    // 页面自检接口
    AT.page = page;
    AT.state = () => ({
      page,
      reduced,
      noWebGL: root.classList.contains('no-webgl'),
      scrollWidth: doc.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      height: doc.documentElement.scrollHeight,
      loader: !!$('#loader'),
      external: AT.audit ? AT.audit().external : []
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
