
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

  

  const CHAPTER_TITLES = ['方案总论', '需求体系', '动力与推进', '头盔与多模态', 'DBD / 离子风', '短时飞行', '平台形态', '研发流程'];
  const PAGES = [
    { label: '首页', path: 'index.html', kind: 'page' },
    ...CHAPTER_TITLES.map((t, i) => ({ label: `第 ${i + 1} 章 ${t}`, path: `chapter-${String(i + 1).padStart(2, '0')}.html`, kind: '章页' })),
    { label: '全文搜索（按卷分片）', path: 'search.html', kind: '检索' },
    { label: '卷 01 立题与需求', path: 'volume-01.html', kind: 'page' },
    { label: '卷 02 分系统', path: 'volume-02.html', kind: 'page' },
    { label: '卷 03 总体与流程', path: 'volume-03.html', kind: 'page' },
    { label: '卷 04 附录与规范', path: 'volume-04.html', kind: 'page' },
    { label: '登记控制台', path: 'register.html', kind: 'page' },
    { label: '决策与风险', path: 'decisions.html', kind: 'page' },
    { label: '关于与可访问性', path: 'about.html', kind: 'page' },
    { label: '首页 · 三个镜头', path: 'index.html#shots', kind: '镜头' },
    { label: '首页 · 卷册索引', path: 'index.html#index', kind: '索引' },
    { label: '首页 · 整机演示', path: 'index.html#assembly', kind: '整机' },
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
          ${link('chapter-01.html', '第 1 章 · 方案总论', '02', true)}
          ${link('chapter-02.html', '第 2 章 · 需求体系', '03', true)}
          ${link('chapter-03.html', '第 3 章 · 动力与推进', '04', true)}
          ${link('chapter-04.html', '第 4 章 · 头盔与多模态', '05', true)}
          ${link('chapter-05.html', '第 5 章 · DBD / 离子风', '06', true)}
          ${link('chapter-06.html', '第 6 章 · 短时飞行', '07', true)}
          ${link('chapter-07.html', '第 7 章 · 平台形态', '08', true)}
          ${link('chapter-08.html', '第 8 章 · 研发流程', '09', true)}
          ${link('register.html', '登记控制台 · 418', '10', true)}
          ${link('decisions.html', '决策与风险', '11', true)}
          ${link('about.html', '关于与可访问性', '12', true)}
        </nav>
        <p class="foot-note" style="margin-top:18px;text-align:left">原型 v3 · 本地离线运行<br>原创代码与图形 · 0 外部请求</p>
      </div>`;
    body.appendChild(dialog);
    const close = () => dialog.close();
    AT.openMenu = () => dialog.showModal();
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

    AT.openPalette = () => {
      if (dialog.open) return;
      dialog.showModal();
      input.value = '';
      render();
      input.focus();
    };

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
  }

  AT.bootOverlays = () => {
    initMobileMenu();
    initPalette();
  };

  
})();
