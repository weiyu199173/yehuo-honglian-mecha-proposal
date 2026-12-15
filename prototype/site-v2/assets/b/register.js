/* 业火红莲 · 方案册 v2 原型交互
   加载器、镜头、转场、目录、登记控制台、决策台与关于页。
   原生 JS，无第三方依赖、无外部请求；所有内容来自本地生成数据。 */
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
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 私密模式忽略 */ }
    },
    clear() {
      try {
        ['yhhl.read', 'yhhl.review', 'yhhl.seen', 'yhhl.wipe'].forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* ignore */ }
    }
  };

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  /* ---------------- toast / copy ---------------- */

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

  /* ---------------- 加载器 ---------------- */

  function initLoader() {
    const loader = $('#loader');
    if (!loader) return;
    const seen = store.get('yhhl.seen', false);
    if (reduced || params.has('skip') || seen) {
      loader.remove();
      body.removeAttribute('aria-busy');
      revealAll();
      return;
    }

    const num = $('#load-num');
    const bar = $('#load-bar');
    const stage = $('#load-stage');
    const glyphBox = $('#load-glyphs');
    const enter = $('#load-enter');
    const glyphs = [];
    const cols = 24;
    const rows = 11;
    for (let i = 0; i < cols * rows; i++) {
      const i2 = doc.createElement('i');
      i2.textContent = '/';
      glyphBox.appendChild(i2);
      glyphs.push(i2);
    }

    let progress = 0;
    let target = 4;
    let done = false;
    const started = performance.now();

    const setStage = (text) => { if (stage) stage.textContent = text; };
    const paint = () => {
      if (num) num.textContent = String(Math.round(progress)).padStart(3, '0');
      if (bar) bar.style.width = progress + '%';
      const lit = Math.round((progress / 100) * glyphs.length);
      glyphs.forEach((g, i) => {
        if (i < lit) g.classList.add('on');
        else g.classList.remove('on');
      });
      if (progress > 30 && progress < 100) {
        const idx = Math.floor(Math.random() * glyphs.length);
        glyphs[idx].textContent = Math.random() > 0.5 ? String(Math.floor(Math.random() * 10)) : '/';
      }
    };

    const timer = setInterval(() => {
      progress += Math.max(0.7, (target - progress) * 0.12);
      if (progress > target) progress = target;
      paint();
      if (progress >= 100) {
        clearInterval(timer);
        finish();
      }
    }, 70);

    const finish = () => {
      if (done) return;
      done = true;
      progress = 100;
      paint();
      store.set('yhhl.seen', true);
      setStage('就绪 / READY');
      if (enter) enter.classList.add('is-on');
      setTimeout(close, 520);
    };

    const close = () => {
      if (!loader.isConnected) return;
      loader.classList.add('is-done');
      body.removeAttribute('aria-busy');
      body.classList.remove('is-locked');
      revealAll();
      setTimeout(() => loader.remove(), 620);
    };

    body.classList.add('is-locked');
    body.setAttribute('aria-busy', 'true');

    (async () => {
      setStage('解析文档结构');
      target = 16;
      await new Promise((r) => setTimeout(r, 80));
      const scene = await Promise.race([AT.ready || Promise.resolve(false), new Promise((r) => setTimeout(() => r(false), 2800))]);
      target = scene ? 46 : 34;
      setStage(scene ? '编译场景着色器' : '场景不可用 · 启用静态海报');
      try { await (doc.fonts ? doc.fonts.ready : Promise.resolve()); } catch (e) { /* ignore */ }
      target = 62;
      setStage('装载方案索引');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      target = 78;
      setStage('校准排版与镜头');
      await new Promise((r) => {
        if (doc.readyState === 'complete') r();
        else window.addEventListener('load', r, { once: true });
        setTimeout(r, 2400);
      });
      target = 92;
      await new Promise((r) => setTimeout(r, Math.max(0, 900 - (performance.now() - started))));
      target = 100;
    })();

    enter && enter.addEventListener('click', finish);
    loader.addEventListener('click', (e) => {
      if (e.target === loader) finish();
    });
    doc.addEventListener('keydown', (e) => {
      if (!loader.isConnected || e.key !== 'Escape') return;
      e.preventDefault();
      finish();
    });
  }

  /* ---------------- 进场 / 光标 / 滚动 ---------------- */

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

  /* ---------------- 转场 ---------------- */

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

  /* ---------------- 移动菜单 + 命令面板 ---------------- */

  const PAGES = [
    { label: '首页', path: 'index.html', kind: 'page' },
    { label: '样例章页 · 第 3 章 动力与推进', path: 'chapter.html', kind: 'page' },
    { label: '登记控制台', path: 'register.html', kind: 'page' },
    { label: '决策与风险', path: 'decisions.html', kind: 'page' },
    { label: '关于与可访问性', path: 'about.html', kind: 'page' },
    { label: '首页 · 三个镜头', path: 'index.html#shots', kind: '占位' },
    { label: '首页 · 卷册索引', path: 'index.html#index', kind: '占位' },
    { label: '首页 · 台账摘要', path: 'index.html#ledger', kind: '占位' },
    { label: '登记 · 仅 P0', path: 'register.html?p=P0', kind: '筛选' },
    { label: '登记 · 动力 PWR 组', path: 'register.html?g=PWR', kind: '筛选' },
    { label: '决策 · 待决 4 项', path: 'decisions.html#decisions', kind: '台账' },
    { label: '风险 · R-01–R-26', path: 'decisions.html#risks', kind: '台账' }
  ];

  function initMobileMenu() {
    const trigger = $('[data-menu]');
    if (!trigger) return;
    const dialog = doc.createElement('dialog');
    dialog.className = 'sheet';
    dialog.id = 'mobile-menu';
    dialog.setAttribute('aria-label', '站点目录');
    const current = page;
    const link = (href, label, num, isPage) => `
      <a href="${href}" ${isPage ? 'data-nav' : ''} ${isPage && href === current ? 'aria-current="page"' : ''}>
        <span>${label}</span><small>${num}</small>
      </a>`;
    dialog.innerHTML = `
      <div class="sheet-head">
        <span class="annot">目录 / INDEX</span>
        <button type="button" data-close>关闭 ESC</button>
      </div>
      <div class="sheet-body">
        <nav class="menu-list" aria-label="全站导航">
          ${link('index.html', '首页 · 封面与索引', '01', true)}
          ${link('chapter.html', '第 3 章 · 动力与推进', '02', true)}
          ${link('register.html', '登记控制台 · 418', '03', true)}
          ${link('decisions.html', '决策与风险', '04', true)}
          ${link('about.html', '关于与可访问性', '05', true)}
        </nav>
        <p class="foot-note" style="margin-top:18px;text-align:left">原型 v2 · 本地离线运行<br>原创代码与图形 · 0 外部请求</p>
      </div>`;
    body.appendChild(dialog);
    const close = () => dialog.close();
    trigger.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) close();
      if (e.target.closest('[data-close]')) close();
    });
    dialog.addEventListener('close', () => trigger.focus());
  }

  function initPalette() {
    const triggers = $$('[data-cmd]');
    if (!triggers.length) return;
    const dialog = doc.createElement('dialog');
    dialog.className = 'palette';
    dialog.setAttribute('aria-label', '快速索引');
    dialog.innerHTML = `
      <div class="pal-input">
        <span class="annot">索引 / ⌘K</span>
        <input id="pal-input" type="text" role="combobox" aria-expanded="true"
          aria-controls="pal-list" aria-autocomplete="list" placeholder="输入页面、章节或台账…" autocomplete="off">
        <button type="button" data-close class="annot">ESC</button>
      </div>
      <div class="pal-list" id="pal-list" role="listbox" aria-label="索引结果"></div>
      <div class="pal-foot"><span>↑↓ 选择</span><span>↵ 打开</span><span>ESC 关闭</span></div>`;
    body.appendChild(dialog);
    const input = $('#pal-input', dialog);
    const list = $('#pal-list', dialog);
    let items = PAGES.slice();
    let active = 0;

    const render = () => {
      const q = input.value.trim().toLowerCase();
      items = PAGES.filter((p) => !q || (p.label + ' ' + p.path + ' ' + p.kind).toLowerCase().includes(q));
      active = 0;
      if (!items.length) {
        list.innerHTML = '<p class="pal-empty">没有匹配项。试试「登记」「决策」「章」。</p>';
        input.removeAttribute('aria-activedescendant');
        return;
      }
      list.innerHTML = items.map((p, i) => `
        <button type="button" class="pal-item" role="option" id="pal-${i}" data-path="${p.path}"
          aria-selected="${i === active}">
          <span class="kind">${esc(p.kind)}</span>
          <span>${esc(p.label)}</span>
          <span class="path">${esc(p.path)}</span>
        </button>`).join('');
      input.setAttribute('aria-activedescendant', 'pal-0');
    };

    const move = (delta) => {
      if (!items.length) return;
      active = (active + delta + items.length) % items.length;
      $$('.pal-item', list).forEach((el, i) => el.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', 'pal-' + active);
      const el = $('#pal-' + active, list);
      el && el.scrollIntoView({ block: 'nearest' });
    };

    const go = (path) => {
      if (!path) return;
      dialog.close();
      store.set('yhhl.wipe', true);
      location.href = path;
    };

    triggers.forEach((t) => t.addEventListener('click', () => {
      dialog.showModal();
      input.value = '';
      render();
      input.focus();
    }));

    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const item = items[active];
        if (item) go(item.path);
      }
    });
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('.pal-item');
      if (btn) go(btn.dataset.path);
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
    dialog.addEventListener('close', () => triggers[0] && triggers[0].focus());

    doc.addEventListener('keydown', (e) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlash = e.key === '/' && !/input|textarea|select/i.test((e.target.tagName || ''));
      if (isCmdK || isSlash) {
        e.preventDefault();
        if (!dialog.open) {
          dialog.showModal();
          input.value = '';
          render();
          input.focus();
        }
      }
    });
  }

    function initShots(){}
  function initVolumeIndex(){}
  function initChapter(){}
  function initRegister(){}
  function initDecisions(){}
  function initAbout(){}
/* ---------------- 登记控制台 ---------------- */

  function initRegister() {
    if (page !== 'register') return;
    const items = DATA.register || [];
    const tbody = $('#reg-list');
    const head = $('#reg-head');
    const empty = $('#reg-empty');
    const result = $('#reg-count');
    const live = $('#reg-live');
    const pager = $('#pager');
    const groupBox = $('#group-list');
    const search = $('#f-q');
    const pSel = $('#f-p');
    const sSel = $('#f-s');
    const cSel = $('#f-c');
    const only = $('#f-only');
    const reset = $('#f-reset');
    const drawer = $('#drawer');
    const drawerBody = $('#drawer-body');
    const drawerHead = $('#drawer-head');
    if (!tbody) return;

    const groups = DATA.groups || [];
    const state = { q: '', g: '', p: '', s: '', c: '', only: false, page: 1, size: 50 };
    let activeId = '';

    const readURL = () => {
      state.q = params.get('q') || '';
      state.g = params.get('g') || '';
      state.p = params.get('p') || '';
      state.s = params.get('s') || '';
      state.c = params.get('c') || '';
      state.only = params.get('only') === '1';
      if (search) search.value = state.q;
      if (pSel) pSel.value = state.p;
      if (sSel) sSel.value = state.s;
      if (cSel) cSel.value = state.c;
      if (only) only.setAttribute('aria-pressed', String(state.only));
    };

    const writeURL = () => {
      const next = new URLSearchParams();
      if (state.q) next.set('q', state.q);
      if (state.g) next.set('g', state.g);
      if (state.p) next.set('p', state.p);
      if (state.s) next.set('s', state.s);
      if (state.c) next.set('c', state.c);
      if (state.only) next.set('only', '1');
      const qs = next.toString();
      history.replaceState(null, '', qs ? '?' + qs : location.pathname);
    };

    const filtered = () => items.filter((it) => {
      if (state.g && it.g !== state.g) return false;
      if (state.p && it.prio !== state.p) return false;
      if (state.s && it.status !== state.s) return false;
      if (state.c && it.cat !== state.c) return false;
      if (state.only && it.prio !== 'P0') return false;
      if (state.q) {
        const q = state.q.toLowerCase();
        const hay = (it.id + ' ' + it.text + ' ' + it.chapter + ' ' + it.deliver + ' ' + it.cat).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const groupName = (code) => {
      const g = groups.find((x) => x.code === code);
      return g ? g.name.replace(/^[A-Z0-9-]+\s*/, '') : code;
    };

    const renderGroups = () => {
      if (!groupBox) return;
      const total = items.length;
      const rows = [`<button type="button" class="group-btn" data-g="" aria-pressed="${!state.g}"><span>全部登记项</span><span>${total}</span></button>`];
      groups.filter((g) => g.count > 0).forEach((g) => {
        rows.push(`<button type="button" class="group-btn" data-g="${g.code}" aria-pressed="${state.g === g.code}">
          <span>${g.code}</span><span>${g.count}</span></button>`);
      });
      groupBox.innerHTML = rows.join('');
      $$('.group-btn', groupBox).forEach((btn) => {
        btn.addEventListener('click', () => {
          state.g = btn.dataset.g;
          state.page = 1;
          render();
        });
      });
    };

    const openDrawer = (item, trigger) => {
      if (!drawer || !drawerBody) return;
      activeId = item.id;
      drawerBody.innerHTML = `
        <span class="d-id">${esc(item.id)} · ${esc(item.g)}</span>
        <h2 id="drawer-title">${esc(item.text)}</h2>
        <dl class="dl">
          <div><dt>优先级</dt><dd>${item.prio === 'P0' ? '<span class="todo">P0</span>' : esc(item.prio)}</dd></div>
          <div><dt>状态</dt><dd>${esc(item.status)}${item.owner ? ' · ' + esc(item.owner) : ''}</dd></div>
          <div><dt>类别</dt><dd>${esc(item.cat)} · ${esc(item.kind)}</dd></div>
          <div><dt>所属章节</dt><dd>${esc(item.chapter || '—')}</dd></div>
          <div><dt>交付物</dt><dd>${esc(item.deliver || '—')}</dd></div>
          <div><dt>来源</dt><dd>${esc(item.src || '—')}</dd></div>
          <div><dt>责任人</dt><dd>${item.owner ? esc(item.owner) : '<span class="todo">待指派</span>'}</dd></div>
          <div><dt>备注</dt><dd>${esc(item.note || '—')}</dd></div>
        </dl>
        <div class="drawer-foot">
          <button type="button" class="btn" data-copy-item="${esc(item.id)}">复制条目链接 <span>⌘</span></button>
        </div>`;
      $$('.reg-row').forEach((r) => r.classList.toggle('is-active', r.dataset.id === item.id));
      drawer.showModal();
      $('[data-copy-item]', drawerBody).addEventListener('click', async () => {
        const url = location.origin + location.pathname + '#' + item.id.toLowerCase();
        const ok = await copyText(url);
        toast(ok ? '条目链接已复制' : '复制失败');
      });
      drawer.dataset.trigger = trigger ? '1' : '';
      if (trigger) drawer._returnTo = trigger;
    };

    const render = () => {
      const list = filtered();
      const pages = Math.max(1, Math.ceil(list.length / state.size));
      if (state.page > pages) state.page = pages;
      const start = (state.page - 1) * state.size;
      const slice = list.slice(start, start + state.size);

      if (head) head.hidden = list.length === 0;
      tbody.hidden = list.length === 0;
      tbody.innerHTML = slice.map((it) => `
        <li>
          <button type="button" class="reg-row" data-id="${esc(it.id)}" ${it.id === activeId ? 'aria-current="true"' : ''}>
            <span class="id">${esc(it.id)}</span>
            <span class="txt">${esc(it.text)}</span>
            <span class="cat">${esc(it.cat)}</span>
            <span class="prio ${it.prio === 'P0' ? 'p0' : ''}">${esc(it.prio)}</span>
            <span class="status ${it.status === '进行中' ? 'doing' : ''}">${esc(it.status)}</span>
          </button>
        </li>`).join('');

      $$('.reg-row', tbody).forEach((row) => {
        row.addEventListener('click', () => {
          const item = items.find((x) => x.id === row.dataset.id);
          if (item) {
            openDrawer(item, row);
            const next = new URLSearchParams(location.search);
            history.replaceState(null, '', location.pathname + (next.toString() ? '?' + next.toString() : '') + '#' + item.id.toLowerCase());
          }
        });
      });

      if (empty) empty.hidden = list.length > 0;
      if (result) result.innerHTML = list.length
        ? `显示 <b>${start + 1}–${Math.min(start + state.size, list.length)}</b> / 共 <b>${list.length}</b> 条`
        : '共 <b>0</b> 条';
      if (live) live.textContent = `筛选结果 ${list.length} 条${state.g ? '，分组 ' + state.g : ''}${state.p ? '，优先级 ' + state.p : ''}`;

      if (pager) {
        pager.innerHTML = '';
        if (pages > 1) {
          const prev = doc.createElement('button');
          prev.type = 'button';
          prev.textContent = '←';
          prev.disabled = state.page === 1;
          prev.setAttribute('aria-label', '上一页');
          prev.addEventListener('click', () => { state.page--; render(); scrollToTable(); });
          pager.appendChild(prev);
          const nums = [];
          for (let p = 1; p <= pages; p++) {
            if (p === 1 || p === pages || Math.abs(p - state.page) <= 2) nums.push(p);
            else if (nums[nums.length - 1] !== '…') nums.push('…');
          }
          nums.forEach((n) => {
            if (n === '…') {
              const span = doc.createElement('span');
              span.textContent = '…';
              span.style.padding = '0 4px';
              pager.appendChild(span);
              return;
            }
            const btn = doc.createElement('button');
            btn.type = 'button';
            btn.textContent = String(n);
            if (n === state.page) btn.setAttribute('aria-current', 'page');
            btn.addEventListener('click', () => { state.page = n; render(); scrollToTable(); });
            pager.appendChild(btn);
          });
          const next = doc.createElement('button');
          next.type = 'button';
          next.textContent = '→';
          next.disabled = state.page === pages;
          next.setAttribute('aria-label', '下一页');
          next.addEventListener('click', () => { state.page++; render(); scrollToTable(); });
          pager.appendChild(next);
          const info = doc.createElement('span');
          info.className = 'pager-info';
          info.textContent = `第 ${state.page} / ${pages} 页 · 每页 ${state.size}`;
          pager.appendChild(info);
        }
        renderGroups();
        writeURL();
      }
    };

    const scrollToTable = () => {
      const top = $('#reg-table').getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    };

    // 选项
    const fillSelect = (sel, values, label) => {
      if (!sel) return;
      const opts = [`<option value="">${label}</option>`].concat(values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`));
      sel.innerHTML = opts.join('');
    };
    fillSelect(pSel, ['P0', 'P1', 'P2'], '全部优先级');
    fillSelect(sSel, ['待办', '进行中'], '全部状态');
    fillSelect(cSel, ['指标与目标值', '安全与风险', '选型与方案', '流程与交付物', '测试与验证', '接口与协议', '排期与资源', '其他待确认', '计算与仿真'], '全部类别');
    readURL();

    let qTimer = 0;
    search && search.addEventListener('input', () => {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        state.q = search.value.trim();
        state.page = 1;
        render();
      }, 120);
    });
    pSel && pSel.addEventListener('change', () => { state.p = pSel.value; state.page = 1; render(); });
    sSel && sSel.addEventListener('change', () => { state.s = sSel.value; state.page = 1; render(); });
    cSel && cSel.addEventListener('change', () => { state.c = cSel.value; state.page = 1; render(); });
    only && only.addEventListener('click', () => {
      state.only = !state.only;
      only.setAttribute('aria-pressed', String(state.only));
      state.page = 1;
      render();
    });
    reset && reset.addEventListener('click', () => {
      state.q = ''; state.g = ''; state.p = ''; state.s = ''; state.c = ''; state.only = false;
      state.page = 1;
      if (search) search.value = '';
      if (pSel) pSel.value = '';
      if (sSel) sSel.value = '';
      if (cSel) cSel.value = '';
      if (only) only.setAttribute('aria-pressed', 'false');
      render();
      toast('已重置筛选');
    });
    $$('[data-clear]').forEach((btn) => btn.addEventListener('click', () => reset && reset.click()));
    $$('[data-only-p0]').forEach((btn) => btn.addEventListener('click', () => {
      if (!state.only) only && only.click();
      else { state.page = 1; render(); }
    }));
    $$('[data-group-jump]').forEach((btn) => btn.addEventListener('click', () => {
      state.g = btn.dataset.groupJump;
      state.page = 1;
      render();
    }));

    // 深链
    if (drawer) {
      drawer.addEventListener('click', (e) => {
        if (e.target === drawer || e.target.closest('[data-close]')) drawer.close();
      });
      drawer.addEventListener('close', () => {
        const back = drawer._returnTo;
        $$('.reg-row').forEach((r) => r.classList.remove('is-active'));
        if (back && back.isConnected) back.focus();
      });
    }

    const deepLink = () => {
      const id = location.hash.replace('#', '').toUpperCase();
      if (!id) return;
      const item = items.find((x) => x.id === id);
      if (!item) return;
      state.q = ''; state.p = ''; state.s = ''; state.c = ''; state.only = false; state.g = '';
      if (search) search.value = '';
      if (pSel) pSel.value = '';
      if (sSel) sSel.value = '';
      if (cSel) cSel.value = '';
      if (only) only.setAttribute('aria-pressed', 'false');
      const index = items.findIndex((x) => x.id === id);
      state.page = Math.floor(index / state.size) + 1;
      render();
      const row = doc.querySelector(`.reg-row[data-id="${id}"]`);
      if (row) {
        openDrawer(item, row);
        row.scrollIntoView({ block: 'center' });
      }
    };

    render();
    deepLink();
    window.addEventListener('hashchange', deepLink);
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    initLoader();
    initReveal();
    initCursor();
    initScrollUI();
    initShotObserver();
    initTransitions();
    initShots();
    initVolumeIndex();
    initMobileMenu();
    initPalette();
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
