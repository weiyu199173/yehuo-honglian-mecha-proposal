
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


  function initDecisions() {
    if (page !== 'decisions') return;
    const decisions = DATA.decisions || [];
    const risks = DATA.risks || [];
    const list = $('#dec-list');
    const detail = $('#dec-detail');
    const tabs = $$('[data-tab]');
    const views = { decisions: $('#view-decisions'), risks: $('#view-risks') };
    const chips = $$('[data-status]');
    const drawer = $('#dec-drawer');
    const drawerBody = $('#dec-drawer-body');
    let status = '全部';
    let active = decisions[0] ? decisions[0].id : '';

    const setView = (name) => {
      Object.entries(views).forEach(([key, el]) => {
        if (el) el.classList.toggle('is-on', key === name);
      });
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
      if (name === 'risks') history.replaceState(null, '', '#risks');
      else history.replaceState(null, '', '#decisions');
      if (!detail) return;
      if (name === 'risks') {
        const chapters = [...new Set(risks.map((r) => r.chapter))];
        detail.innerHTML = `
          <div class="d-top"><span class="d-id">RISK LEDGER</span><span class="d-status">${risks.length} 条</span></div>
          <h2 id="dec-detail-title">风险按章分组，不编造评分</h2>
          <p class="d-note">原稿只给出风险表述、来源与关联组，没有概率或影响分值；因此这里用密度与分组呈现，不做红黄绿评级。每条风险可跳到对应登记组。</p>
          <dl class="dl">
            <div><dt>覆盖章节</dt><dd>${chapters.length} 章</dd></div>
            <div><dt>最高密度</dt><dd>${esc(chapters.map((c) => c + ' · ' + risks.filter((r) => r.chapter === c).length).sort((a, b) => parseInt(b.split('·')[1]) - parseInt(a.split('·')[1]))[0] || '—')}</dd></div>
            <div><dt>关联组</dt><dd>${esc([...new Set(risks.map((r) => r.group))].join(' · '))}</dd></div>
            <div><dt>处理方式</dt><dd>按章分组 + 关联组跳转；不提供网页内状态修改</dd></div>
          </dl>
          <div class="actions"><a class="btn" href="register.html?p=P0" data-nav>看 P0 登记项 <span>→</span></a></div>`;
      } else {
        paintDetail(decisions.find((d) => d.id === active));
      }
    };

    const groupLink = (text) => {
      const match = String(text || '').match(/TBD-([A-Z0-9-]+?)-\d+/);
      if (match) return 'register.html?g=' + match[1];
      const rd = String(text || '').match(/RD\d+/);
      if (rd) return 'register.html?g=' + rd[0];
      return 'register.html';
    };

    const paintDetail = (d) => {
      if (!detail) return;
      if (!d) {
        detail.innerHTML = '<div class="dec-empty">选择左侧任一条决策<br>查看问题、决议与阻塞</div>';
        return;
      }
      const open = d.status === '待决';
      detail.innerHTML = `
        <div class="d-top">
          <span class="d-id">${esc(d.id)}</span>
          <span class="d-status ${open ? 'open' : ''}">${esc(d.status)}${d.date ? ' · ' + esc(d.date) : ''}</span>
        </div>
        <h2 id="dec-detail-title">${esc(d.title)}</h2>
        <dl class="dl">
          <div><dt>问题</dt><dd>${esc(d.question || '—')}</dd></div>
          <div><dt>决议</dt><dd>${d.decision ? esc(d.decision) : '<span class="todo">待决 · 尚无决议</span>'}</dd></div>
          <div><dt>影响</dt><dd>${esc(d.impact || '—')}</dd></div>
          <div><dt>阻塞</dt><dd>${esc(d.blocks || '—')}</dd></div>
          <div><dt>关联章</dt><dd>${esc(d.chapter || '—')}</dd></div>
          <div><dt>依据</dt><dd>${esc(d.basis || (open ? '待评审' : '—'))}</dd></div>
        </dl>
        <div class="actions">
          <a class="btn" href="${groupLink(d.blocks)}" data-nav>查看关联登记项 <span>→</span></a>
          <button type="button" class="btn is-ghost" data-copy-dec="${esc(d.id)}">复制链接</button>
        </div>`;
      const copy = $('[data-copy-dec]', detail);
      copy && copy.addEventListener('click', async () => {
        const ok = await copyText(location.origin + location.pathname + '#decisions-' + d.id);
        toast(ok ? '决策链接已复制' : '复制失败');
      });
    };

    const render = () => {
      if (!list) return;
      const shown = decisions.filter((d) => status === '全部' || d.status === status);
      if (shown.length && !shown.some((d) => d.id === active)) active = shown[0].id;
      list.innerHTML = shown.map((d) => `
        <li>
          <button type="button" class="dec-row ${d.id === active ? 'is-active' : ''}" data-id="${d.id}">
            <span class="id">${esc(d.id)}</span>
            <span class="t">${esc(d.title)}</span>
            <span class="st ${d.status === '待决' ? 'open' : ''}">${esc(d.status)}</span>
            <span class="ch">${esc(d.chapter || '—')}</span>
            <span class="dt">${esc(d.date || '—')}</span>
          </button>
        </li>`).join('');
      $$('.dec-row', list).forEach((row) => {
        row.addEventListener('click', () => {
          active = row.dataset.id;
          const d = decisions.find((x) => x.id === active);
          $$('.dec-row', list).forEach((r) => r.classList.toggle('is-active', r === row));
          paintDetail(d);
          if (narrowMQ.matches && drawer && drawerBody) {
            drawerBody.innerHTML = detail.innerHTML;
            const link = drawerBody.querySelector('a.btn');
            link && link.setAttribute('data-nav', '');
            const copy = $('[data-copy-dec]', drawerBody);
            copy && copy.addEventListener('click', async () => {
              const ok = await copyText(location.origin + location.pathname + '#decisions-' + active);
              toast(ok ? '决策链接已复制' : '复制失败');
            });
            drawer.showModal();
            drawer._back = row;
          }
          history.replaceState(null, '', '#decisions-' + active);
        });
      });
      paintDetail(decisions.find((d) => d.id === active));
    };

    tabs.forEach((t) => t.addEventListener('click', () => setView(t.dataset.tab)));
    chips.forEach((chip) => chip.addEventListener('click', () => {
      status = chip.dataset.status;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      render();
    }));

    // 风险
    const riskBox = $('#risk-list');
    if (riskBox) {
      const groups = [];
      risks.forEach((r) => {
        let g = groups.find((x) => x.chapter === r.chapter);
        if (!g) { g = { chapter: r.chapter, items: [] }; groups.push(g); }
        g.items.push(r);
      });
      riskBox.innerHTML = groups.map((g) => `
        <section class="risk-group">
          <h3>${esc(g.chapter)} <span>${g.items.length} 条</span></h3>
          ${g.items.map((r) => `
            <article class="risk-card" id="risk-${r.id.toLowerCase()}">
              <span class="id">${esc(r.id)}</span>
              <div>
                <p>${esc(r.desc)}</p>
                <div class="meta"><span>来源 ${esc(r.source || '—')}</span><span>关联组 ${esc(r.group)}</span>
                  <a href="register.html?g=${esc(r.group)}" data-nav>查看登记项 →</a></div>
              </div>
            </article>`).join('')}
        </section>`).join('');
    }

    if (drawer) {
      drawer.addEventListener('click', (e) => {
        if (e.target === drawer || e.target.closest('[data-close]')) drawer.close();
      });
      drawer.addEventListener('close', () => {
        if (drawer._back && drawer._back.isConnected) drawer._back.focus();
      });
    }

    const deep = () => {
      const hash = location.hash;
      if (hash.startsWith('#risks') || hash.startsWith('#risk-')) {
        setView('risks');
        const el = doc.getElementById(hash.slice(1));
        if (el) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }), 80);
        return;
      }
      setView('decisions');
      const m = hash.match(/#decisions-(D-\d+)/i);
      if (m) {
        const id = m[1].toUpperCase();
        const d = decisions.find((x) => x.id === id);
        if (d) {
          active = id;
          status = '全部';
          chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.status === '全部')));
          render();
          if (narrowMQ.matches) {
            const row = doc.querySelector('.dec-row[data-id="' + id + '"]');
            if (row) setTimeout(() => row.click(), 60);
          }
        }
      }
    };
    render();
    deep();
    window.addEventListener('hashchange', deep);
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
