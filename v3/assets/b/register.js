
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


  function initRegister() {
    if (page !== 'register') return;
    const META = DATA.regMeta || { total: 0, size: 50, shards: 0 };
    const items = [];
    const shardCache = new Map();
    let loadedAll = false;
    const mapRow = (r) => ({ id: r.i, g: r.g, text: r.t, prio: r.p, status: r.s, cat: r.c, kind: r.k, chap: r.d });
    const loadShard = async (n) => {
      if (shardCache.has(n)) return shardCache.get(n);
      const res = await fetch(`assets/data/reg-${n}.json`);
      if (!res.ok) throw new Error('shard ' + n);
      const rows = (await res.json()).map(mapRow);
      shardCache.set(n, rows);
      rows.forEach((row) => { if (!items.some((x) => x.id === row.id)) items.push(row); });
      return rows;
    };
    const ensureAll = async () => {
      if (loadedAll) return;
      const pending = [];
      for (let n = 1; n <= META.shards; n++) pending.push(loadShard(n));
      await Promise.all(pending);
      loadedAll = true;
    };
    const chapterLabel = (num) => {
      const ch = (DATA.chapters || []).find((x) => x.num === num);
      return ch ? `${ch.num} ${ch.title}` : (num ? `${num} 章` : '');
    };
    const detailCache = {};
    const loadDetail = async (item) => {
      if (item._detail) return;
      try {
        if (!detailCache[item.g]) {
          const res = await fetch(`assets/data/reg/${item.g}.json`);
          detailCache[item.g] = res.ok ? await res.json() : {};
        }
        const d = detailCache[item.g][item.id] || {};
        item.ch = d.ch || ''; item.deliver = d.deliver || ''; item.src = d.src || '';
        item.note = d.note || ''; item.owner = d.owner || '';
      } catch (e) { item._detail = 'error'; return; }
      item._detail = true;
    };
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
      history.replaceState(null, '', (qs ? '?' + qs : location.pathname) + location.hash);
    };

    const filtered = () => items.filter((it) => {
      if (state.g && it.g !== state.g) return false;
      if (state.p && it.prio !== state.p) return false;
      if (state.s && it.status !== state.s) return false;
      if (state.c && it.cat !== state.c) return false;
      if (state.only && it.prio !== 'P0') return false;
      if (state.q) {
        const q = state.q.toLowerCase();
        const hay = (it.id + ' ' + it.text + ' ' + chapterLabel(it.chap) + ' ' + (it.deliver || '') + ' ' + it.cat).toLowerCase();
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
        btn.addEventListener('click', async () => {
          await ensureAll();
          state.g = btn.dataset.g;
          state.page = 1;
          render();
        });
      });
    };

    const paintDrawer = (item) => {
      if (!drawer || !drawerBody) return;
      const pending = item._detail === undefined ? '载入中…' : '—';
      drawerBody.innerHTML = `
        <span class="d-id">${esc(item.id)} · ${esc(item.g)}</span>
        <h2 id="drawer-title">${esc(item.text)}</h2>
        <dl class="dl">
          <div><dt>优先级</dt><dd>${item.prio === 'P0' ? '<span class="todo">P0</span>' : esc(item.prio)}</dd></div>
          <div><dt>状态</dt><dd>${esc(item.status)}${item.owner ? ' · ' + esc(item.owner) : ''}</dd></div>
          <div><dt>类别</dt><dd>${esc(item.cat)} · ${esc(item.kind)}</dd></div>
          <div><dt>所属章节</dt><dd>${esc(item.ch || chapterLabel(item.chap) || pending)}</dd></div>
          <div><dt>交付物</dt><dd>${esc(item.deliver || pending)}</dd></div>
          <div><dt>来源</dt><dd>${esc(item.src || pending)}</dd></div>
          <div><dt>责任人</dt><dd>${item.owner ? esc(item.owner) : '<span class="todo">待指派</span>'}</dd></div>
          <div><dt>备注</dt><dd>${esc(item.note || pending)}</dd></div>
        </dl>
        <div class="drawer-foot">
          <button type="button" class="btn" data-copy-item="${esc(item.id)}">复制条目链接 <span>⌘</span></button>
        </div>`;
      $('[data-copy-item]', drawerBody).addEventListener('click', async () => {
        const url = location.origin + location.pathname + '#' + item.id.toLowerCase();
        const ok = await copyText(url);
        toast(ok ? '条目链接已复制' : '复制失败');
      });
    };

    const openDrawer = (item, trigger) => {
      if (!drawer || !drawerBody) return;
      activeId = item.id;
      $$('.reg-row').forEach((r) => r.classList.toggle('is-active', r.dataset.id === item.id));
      paintDrawer(item);
      drawer.classList.add('is-open');
      drawer.showModal();
      drawer.dataset.trigger = trigger ? '1' : '';
      if (trigger) drawer._returnTo = trigger;
      loadDetail(item).then(() => { if (drawer.open) paintDrawer(item); });
    };

    const render = () => {
      const all = loadedAll || !!(state.q || state.g || state.p || state.s || state.c || state.only);
      const list = filtered();
      const total = all ? list.length : META.total;
      const pages = Math.max(1, Math.ceil(total / state.size));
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
        ? `显示 <b>${start + 1}–${Math.min(start + state.size, list.length)}</b> / 共 <b>${total}</b> 条${all ? '' : ` · 已载入 ${items.length}`}`
        : (all ? '共 <b>0</b> 条' : '数据载入中…');
      if (live) live.textContent = `筛选结果 ${list.length} 条${state.g ? '，分组 ' + state.g : ''}${state.p ? '，优先级 ' + state.p : ''}${all ? '' : '，首片已载入'}`;

      if (pager) {
        pager.innerHTML = '';
        if (pages > 1) {
          const prev = doc.createElement('button');
          prev.type = 'button';
          prev.textContent = '←';
          prev.disabled = state.page === 1;
          prev.setAttribute('aria-label', '上一页');
          prev.addEventListener('click', async () => { await ensureAll(); state.page--; render(); scrollToTable(); });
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
            btn.addEventListener('click', async () => { await ensureAll(); state.page = n; render(); scrollToTable(); });
            pager.appendChild(btn);
          });
          const next = doc.createElement('button');
          next.type = 'button';
          next.textContent = '→';
          next.disabled = state.page === pages;
          next.setAttribute('aria-label', '下一页');
          next.addEventListener('click', async () => { await ensureAll(); state.page++; render(); scrollToTable(); });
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
      qTimer = setTimeout(async () => {
        state.q = search.value.trim();
        state.page = 1;
        if (state.q) { await ensureAll(); }
        render();
      }, 160);
    });
    pSel && pSel.addEventListener('change', async () => { await ensureAll(); state.p = pSel.value; state.page = 1; render(); });
    sSel && sSel.addEventListener('change', async () => { await ensureAll(); state.s = sSel.value; state.page = 1; render(); });
    cSel && cSel.addEventListener('change', async () => { await ensureAll(); state.c = cSel.value; state.page = 1; render(); });
    only && only.addEventListener('click', () => {
      state.only = !state.only;
      only.setAttribute('aria-pressed', String(state.only));
      state.page = 1;
      ensureAll().then(render);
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
      else { state.page = 1; ensureAll().then(render); }
    }));
    $$('[data-group-jump]').forEach((btn) => btn.addEventListener('click', async () => {
      await ensureAll();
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
        drawer.classList.remove('is-open');
        const back = drawer._returnTo;
        $$('.reg-row').forEach((r) => r.classList.remove('is-active'));
        if (back && back.isConnected) back.focus();
      });
    }

    const deepLink = async () => {
      const raw = location.hash.replace(/^#/, '');
      if (!raw) return;
      let id = raw;
      try { id = decodeURIComponent(raw); } catch (e) {  }
      id = id.toUpperCase();
      await ensureAll();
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

    (async () => {
      try { await loadShard(1); } catch (e) {  }
      if (state.q || state.g || state.p || state.s || state.c || state.only || location.hash) {
        try { await ensureAll(); } catch (e) {  }
      }
      render();
      deepLink();
    })();
    window.addEventListener('hashchange', deepLink);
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
