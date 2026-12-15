/* ==========================================================================
   业火红莲 · 登记控制台（原型）
   原生 JS，无依赖、无外部请求。数据来自 data/register.js（src/register/** 快照）。

   状态：q 搜索 / g 分组 / p 优先级 / s 状态 / c 类别 / pg 页码 / #id 详情
   与 URL 双向同步：筛选用 replaceState，详情用 pushState（浏览器前进后退可用）。
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.YHHL_REGISTER;
  var PAGE = 50;
  var FIELDS = DATA.fields || ['id', 'group', 'prio', 'status', 'cat', 'text', 'deliver', 'source', 'chapter', 'kind', 'owner', 'due', 'note'];

  /* ---------- 数据整形 ---------- */

  var ITEMS = DATA.items.map(function (row) {
    var it = {};
    for (var i = 0; i < FIELDS.length; i++) it[FIELDS[i]] = row[i] || '';
    it.src = (it.source.match(/[\d.]+/) || [''])[0];
    it.blob = [it.id, it.text, it.cat, it.deliver, it.chapter, it.source, it.kind, it.note, it.owner]
      .join(' ').toLowerCase();
    return it;
  });
  var BY_ID = {};
  ITEMS.forEach(function (it) { BY_ID[it.id.toLowerCase()] = it; });

  var GROUP_NAME = {};
  DATA.groups.forEach(function (g) { GROUP_NAME[g.code] = g.name; });

  var STATUS_CLASS = { '进行中': 's-doing', '已确认': 's-done', '已关闭': 's-closed', '不适用': 's-na' };
  var PRIO_CLASS = { P0: 'p0', P1: 'p1', P2: 'p2' };

  /* ---------- DOM ---------- */

  var $ = function (id) { return document.getElementById(id); };
  var qInput = $('q'), qClear = $('qClear');
  var fGroup = $('fGroup'), fPrio = $('fPrio'), fStatus = $('fStatus'), fCat = $('fCat');
  var fP0 = $('fP0'), p0n = $('p0n'), fReset = $('fReset'), fpanel = $('fpanel');
  var ftoggle = $('ftoggle'), fcount = $('fcount'), fdone = $('fdone');
  var countEl = $('count'), rowsEl = $('rows'), gridEl = $('grid'), tablewrap = $('tablewrap');
  var railList = $('railList'), railAll = $('railAll'), railTotal = $('railTotal');
  var listTotal = $('listTotal'), listUrl = $('listUrl');
  var emptyEl = $('empty'), emptyDesc = $('emptyDesc');
  var pager = $('pager'), pgPrev = $('pgPrev'), pgNext = $('pgNext'), pgNums = $('pgNums');
  var drawer = $('drawer'), scrim = $('scrim'), dClose = $('dClose');
  var dIdent = $('dIdent'), dTitle = $('dTitle'), dBadges = $('dBadges'), dMeta = $('dMeta');
  var dDeliver = $('dDeliver'), dNote = $('dNote'), dNoteWrap = $('dNoteWrap');
  var dCopy = $('dCopy'), dPrev = $('dPrev'), dNext = $('dNext');
  var toastEl = $('toast');

  /* ---------- 状态 ---------- */

  var st = { q: '', g: '', p: '', s: '', c: '', page: 1, openId: '', lastFocus: null };
  var searchTimer = 0;
  var lastRailG = null;

  // 抽屉为模态：打开时把页面主体设为 inert，避免焦点游走到被遮罩的列表
  var chrome = [document.querySelector('.topbar'), document.querySelector('main')];
  function setChromeInert(on) {
    chrome.forEach(function (el) {
      if (!el) return;
      if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  }

  function match(it, skip) {
    if (skip !== 'q' && st.q && it.blob.indexOf(st.q) === -1) return false;
    if (skip !== 'g' && st.g && it.group !== st.g) return false;
    if (skip !== 'p' && st.p && it.prio !== st.p) return false;
    if (skip !== 's' && st.s && it.status !== st.s) return false;
    if (skip !== 'c' && st.c && it.cat !== st.c) return false;
    return true;
  }

  function filtered() { return ITEMS.filter(function (it) { return match(it, ''); }); }

  function facet(dim) {
    var map = {};
    ITEMS.forEach(function (it) { if (match(it, dim)) map[it[dim]] = (map[it[dim]] || 0) + 1; });
    return map;
  }

  function activeCount() {
    return [st.q, st.g, st.p, st.s, st.c].filter(Boolean).length;
  }

  /* ---------- 文本工具 ---------- */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 先按命中切分原文再逐段转义，避免 HTML 实体被搜索串误伤
  function hl(text, q) {
    if (!q) return esc(text);
    var lower = text.toLowerCase(), out = '', from = 0, at = lower.indexOf(q);
    while (at !== -1) {
      out += esc(text.slice(from, at)) + '<mark>' + esc(text.slice(at, at + q.length)) + '</mark>';
      from = at + q.length;
      at = lower.indexOf(q, from);
    }
    return out + esc(text.slice(from));
  }

  /* ---------- 渲染：顶部统计 ---------- */

  function renderStats() {
    var p0 = 0, p1 = 0, p2 = 0, own = 0;
    ITEMS.forEach(function (it) {
      if (it.prio === 'P0') p0++; else if (it.prio === 'P1') p1++; else p2++;
      if (!it.owner) own++;
    });
    $('stTotal').textContent = ITEMS.length;
    $('stP0').textContent = p0;
    $('stGroup').textContent = DATA.groups.length;
    $('stOwn').textContent = own;
    $('stOwnNote').textContent = '已指派责任人 ' + (ITEMS.length - own) + ' 条';
    $('lgP0').textContent = p0;
    $('lgP1').textContent = p1;
    $('lgP2').textContent = p2;
    $('railGroups').textContent = DATA.groups.length;
    var segs = document.querySelectorAll('.dist-bar .seg');
    if (segs.length === 3) {
      var t = ITEMS.length || 1;
      segs[0].style.width = (p0 / t * 100).toFixed(1) + '%';
      segs[1].style.width = (p1 / t * 100).toFixed(1) + '%';
      segs[2].style.width = (p2 / t * 100).toFixed(1) + '%';
    }
  }

  /* ---------- 渲染：分组轨 ---------- */

  function renderRail() {
    var counts = facet('group');
    var allN = ITEMS.filter(function (it) { return match(it, 'g'); }).length;
    railTotal.textContent = allN;
    railAll.setAttribute('aria-current', st.g ? 'false' : 'true');

    var html = '', q = st.q;
    DATA.groups.forEach(function (g) {
      var n = counts[g.code] || 0;
      html += '<li><button class="rail-item" type="button" data-g="' + esc(g.code) + '"' +
        ' aria-current="' + (st.g === g.code ? 'true' : 'false') + '"' +
        ' data-zero="' + (n === 0 ? 'true' : 'false') + '"' +
        ' title="' + esc(g.name) + '">' +
        '<span class="g-code">' + hl(g.code, q) + '</span>' +
        '<span class="g-name">' + esc(g.name.replace(g.code, '').trim()) + '</span>' +
        '<b>' + n + '</b></button></li>';
    });
    railList.innerHTML = html;
  }

  /* ---------- 渲染：筛选控件 ---------- */

  function fillSelect(sel, allLabel, options, value, counts) {
    var html = '<option value="">' + allLabel + '（' + (counts.__all || 0) + '）</option>';
    options.forEach(function (o) {
      var v = o.value, n = counts[v] || 0;
      html += '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') +
        (n === 0 && v !== value ? ' disabled' : '') + '>' + esc(o.label) + '（' + n + '）</option>';
    });
    sel.innerHTML = html;
    sel.value = value;
    var box = sel.closest('.sel');
    if (box) box.classList.toggle('is-set', !!value);
  }

  function renderFilters() {
    var fc = facet('group'), fp = facet('prio'), fs = facet('status'), fcc = facet('cat');
    fc.__all = ITEMS.filter(function (i) { return match(i, 'g'); }).length;
    fp.__all = ITEMS.filter(function (i) { return match(i, 'p'); }).length;
    fs.__all = ITEMS.filter(function (i) { return match(i, 's'); }).length;
    fcc.__all = ITEMS.filter(function (i) { return match(i, 'c'); }).length;

    fillSelect(fGroup, '全部', DATA.groups.map(function (g) {
      return { value: g.code, label: g.code + ' ' + g.name.replace(g.code, '').trim() };
    }), st.g, fc);

    fillSelect(fPrio, '全部', DATA.meta.prio.map(function (p) {
      return { value: p.code, label: p.code };
    }), st.p, fp);

    fillSelect(fStatus, '全部', DATA.meta.status.map(function (s) {
      return { value: s.name, label: s.name };
    }), st.s, fs);

    fillSelect(fCat, '全部', DATA.meta.cats.map(function (c) {
      return { value: c.name, label: c.name };
    }), st.c, fcc);

    var p0total = fp.P0 || 0;
    p0n.textContent = p0total;
    fP0.setAttribute('aria-pressed', st.p === 'P0' ? 'true' : 'false');

    var n = activeCount();
    fcount.textContent = n;
    ftoggle.setAttribute('aria-expanded', fpanel.classList.contains('is-open') ? 'true' : 'false');
  }

  /* ---------- 渲染：列表 ---------- */

  function visibleSlice() {
    var all = filtered();
    var pages = Math.max(1, Math.ceil(all.length / PAGE));
    if (st.page > pages) st.page = pages;
    var start = (st.page - 1) * PAGE;
    return { all: all, pages: pages, start: start, list: all.slice(start, start + PAGE) };
  }

  function renderTable(vs) {
    var q = st.q;
    var html = vs.list.map(function (it) {
      var pc = PRIO_CLASS[it.prio] || '';
      return '<tr data-id="' + esc(it.id) + '"' + (st.openId === it.id ? ' class="is-active"' : '') + '>' +
        '<td class="c-id"><button class="idlink" type="button" data-open="' + esc(it.id) + '"' +
        ' aria-label="打开 ' + esc(it.id) + ' 详情">' + hl(it.id, q) + '</button></td>' +
        '<td class="c-text">' + hl(it.text, q) + '</td>' +
        '<td class="c-cat">' + esc(it.cat) + '</td>' +
        '<td class="c-prio"><span class="badge-prio ' + pc + '">' + esc(it.prio) + '</span></td>' +
        '<td class="c-status"><span class="badge-status ' + (STATUS_CLASS[it.status] || '') + '">' +
        esc(it.status) + '</span></td>' +
        '<td class="c-owner">' + (it.owner ? esc(it.owner) : '待指派') + '</td>' +
        '<td class="c-src" title="' + esc(it.source) + '">' + esc(it.src || '—') + '</td>' +
        '</tr>';
    }).join('');
    rowsEl.innerHTML = html;

    gridEl.querySelector('caption').textContent =
      '登记项列表，筛选后 ' + vs.all.length + ' 条，第 ' + st.page + ' / ' + vs.pages + ' 页';

    var has = vs.all.length > 0;
    emptyEl.hidden = has;
    tablewrap.hidden = !has;
    pager.hidden = !has;
    if (!has) {
      emptyDesc.textContent = '当前筛选下 0 条 · ' + (st.q ? '关键词「' + st.q + '」' : '条件组合过窄');
    }
  }

  function renderCount(vs) {
    var from = vs.all.length ? vs.start + 1 : 0;
    var to = Math.min(vs.start + PAGE, vs.all.length);
    countEl.innerHTML = '<b>' + from + '–' + to + '</b> / ' + vs.all.length + ' 条';
    countEl.title = '显示第 ' + from + '–' + to + ' 条，命中 ' + vs.all.length + ' 条，全量 ' + ITEMS.length + ' 条';
    listTotal.textContent = vs.all.length;
  }

  function renderPager(vs) {
    pgPrev.disabled = st.page <= 1;
    pgNext.disabled = st.page >= vs.pages;
    var cur = st.page, pages = vs.pages, nums = [], i;
    for (i = 1; i <= pages; i++) {
      if (i === 1 || i === pages || Math.abs(i - cur) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    pgNums.innerHTML = nums.map(function (p) {
      if (p === '…') return '<span class="pg-gap" aria-hidden="true">…</span>';
      return '<button class="pg-num" type="button" data-pg="' + p + '"' +
        (p === cur ? ' aria-current="page"' : '') + ' aria-label="第 ' + p + ' 页">' + p + '</button>';
    }).join('');
  }

  function renderUrl() {
    var p = new URLSearchParams();
    if (st.q) p.set('q', st.q);
    if (st.g) p.set('g', st.g);
    if (st.p) p.set('p', st.p);
    if (st.s) p.set('s', st.s);
    if (st.c) p.set('c', st.c);
    if (st.page > 1) p.set('pg', st.page);
    var txt = p.toString();
    var shown = txt;
    try { shown = decodeURIComponent(txt); } catch (e) { shown = txt; }
    listUrl.textContent = shown ? '?' + shown : '无筛选参数';
    listUrl.title = '当前视图可分享：' + (window.location.pathname.split('/').pop() || 'index.html') +
      (txt ? '?' + txt : '');
  }

  function render() {
    var vs = visibleSlice();
    renderRail();
    renderFilters();
    renderTable(vs);
    renderCount(vs);
    renderPager(vs);
    renderUrl();
    if (st.g !== lastRailG) { lastRailG = st.g; revealRail(); }
    if (st.openId) markActiveRow();
  }

  function revealRail() {
    var box = railAll.parentNode;
    if (!box || box.scrollWidth <= box.clientWidth + 4) return;
    var b = st.g ? railList.querySelector('.rail-item[aria-current="true"]') : railAll;
    if (!b) return;
    var left = b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }

  function markActiveRow() {
    var row = rowsEl.querySelector('tr[data-id="' + st.openId + '"]');
    if (row) {
      row.classList.add('is-active');
      row.classList.add('is-flash');
      window.setTimeout(function () { row.classList.remove('is-flash'); }, 1300);
      row.scrollIntoView({ block: 'nearest' });
    }
  }

  /* ---------- URL 同步 ---------- */

  function urlFor(pushId) {
    var p = new URLSearchParams();
    if (st.q) p.set('q', st.q);
    if (st.g) p.set('g', st.g);
    if (st.p) p.set('p', st.p);
    if (st.s) p.set('s', st.s);
    if (st.c) p.set('c', st.c);
    if (st.page > 1) p.set('pg', st.page);
    return window.location.pathname + (p.toString() ? '?' + p.toString() : '') +
      (pushId ? '#' + pushId.toLowerCase() : '');
  }

  function writeUrl(mode) {
    var url = urlFor(st.openId);
    try {
      if (mode === 'push') window.history.pushState({ reg: 1, id: st.openId }, '', url);
      else window.history.replaceState({ reg: 1, id: st.openId }, '', url);
    } catch (e) { /* file:// 下若被拒绝，忽略，页面功能不受影响 */ }
  }

  function readUrl() {
    var p = new URLSearchParams(window.location.search);
    st.q = (p.get('q') || '').trim();
    st.g = p.get('g') || '';
    st.p = p.get('p') || '';
    st.s = p.get('s') || '';
    st.c = p.get('c') || '';
    st.page = Math.max(1, parseInt(p.get('pg'), 10) || 1);
    var h = decodeURIComponent((window.location.hash || '').replace(/^#/, '')).toLowerCase();
    st.openId = h && BY_ID[h] ? BY_ID[h].id : '';
    qInput.value = st.q;
    qClear.hidden = !st.q;
  }

  /* ---------- 详情抽屉 ---------- */

  function metaRow(k, v, empty) {
    return '<dt>' + k + '</dt><dd' + (empty ? ' class="is-empty"' : '') + '>' +
      (v ? esc(v) : '待补充') + '</dd>';
  }

  function order() {
    var ids = filtered().map(function (it) { return it.id; });
    if (st.openId && ids.indexOf(st.openId) === -1) {
      ids = ITEMS.map(function (it) { return it.id; });
    }
    return ids;
  }

  function fillDrawer(it) {
    dIdent.textContent = it.id;
    dTitle.textContent = it.text;
    dBadges.innerHTML =
      '<span class="badge-prio ' + (PRIO_CLASS[it.prio] || '') + '">' + esc(it.prio) + '</span>' +
      '<span class="dw-tag">' + esc(it.kind || '确认') + '</span>' +
      '<span class="badge-status ' + (STATUS_CLASS[it.status] || '') + '">' + esc(it.status) + '</span>' +
      '<span class="dw-tag">' + esc(it.cat) + '</span>';

    dMeta.innerHTML =
      metaRow('登记组', it.group + ' · ' + (GROUP_NAME[it.group] || '').replace(it.group, '').trim()) +
      metaRow('章节', it.chapter) +
      metaRow('来源', it.source) +
      metaRow('责任人', it.owner, !it.owner) +
      metaRow('计划节点', it.due, !it.due);

    dDeliver.textContent = it.deliver || '待补充';
    dDeliver.classList.toggle('is-empty', !it.deliver);
    dNoteWrap.hidden = !it.note;
    dNote.textContent = it.note || '';
    dNote.classList.toggle('is-empty', !it.note);

    var ids = order(), i = ids.indexOf(it.id);
    dPrev.disabled = i <= 0;
    dNext.disabled = i === -1 || i >= ids.length - 1;
    dCopy.classList.remove('is-ok');
    dCopy.textContent = '复制深链';
  }

  function open_(id, opts) {
    opts = opts || {};
    var it = BY_ID[String(id).toLowerCase()];
    if (!it) { toast('未找到登记项：' + String(id)); return; }
    st.openId = it.id;
    // 深链 / 上下条：把所在页翻到该条，保证列表里能看到高亮行
    if (opts.reveal !== false) {
      var idx = filtered().findIndex(function (x) { return x.id === it.id; });
      if (idx >= 0) st.page = Math.floor(idx / PAGE) + 1;
    }
    fillDrawer(it);
    drawer.classList.add('is-open');
    drawer.removeAttribute('inert');
    setChromeInert(true);
    drawer.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    requestAnimationFrame(function () { scrim.classList.add('is-in'); });
    document.body.classList.add('is-locked');
    if (opts.push !== false) writeUrl('push');
    render();
    if (opts.focus !== false) {
      dTitle.setAttribute('tabindex', '-1');
      dTitle.focus({ preventScroll: true });
    }
    if (opts.scroll !== false) markActiveRow();
  }

  function close_(opts) {
    opts = opts || {};
    if (!st.openId) return;
    st.openId = '';
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
    setChromeInert(false);
    scrim.classList.remove('is-in');
    window.setTimeout(function () { if (!st.openId) scrim.hidden = true; }, 260);
    document.body.classList.remove('is-locked');
    if (opts.write !== false) writeUrl('replace');
    render();
    if (opts.restore !== false) {
      var back = st.lastFocus;
      st.lastFocus = null;
      if (back && document.contains(back)) back.focus();
      else qInput.focus();
    }
  }

  function step(dir) {
    var ids = order(), i = ids.indexOf(st.openId);
    var next = i + dir;
    if (i === -1 || next < 0 || next >= ids.length) return;
    st.lastFocus = null;
    open_(ids[next], { push: false, scroll: false });
  }

  /* ---------- 提示 ---------- */

  var toastTimer = 0;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-in');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-in'); }, ms || 2400);
  }

  function shareUrl(id) {
    var raw = window.location.href.split('#')[0].split('?')[0];
    var p = new URLSearchParams();
    if (st.q) p.set('q', st.q);
    if (st.g) p.set('g', st.g);
    if (st.p) p.set('p', st.p);
    if (st.s) p.set('s', st.s);
    if (st.c) p.set('c', st.c);
    return raw + (p.toString() ? '?' + p.toString() : '') + '#' + id.toLowerCase();
  }

  function copyLink() {
    var id = st.openId;
    if (!id) return;
    var url = shareUrl(id);
    var done = function () {
      dCopy.classList.add('is-ok');
      dCopy.textContent = '已复制';
      toast('已复制深链 #' + id.toLowerCase());
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else { fallback(); }

    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done();
      else toast('剪贴板不可用，请手动复制：' + url, 6000);
    }
  }

  /* ---------- 筛选动作 ---------- */

  function setFilter(key, value) {
    st[key] = value;
    st.page = 1;
    render();
    writeUrl('replace');
  }

  function resetAll() {
    st.q = ''; st.g = ''; st.p = ''; st.s = ''; st.c = ''; st.page = 1;
    qInput.value = '';
    qClear.hidden = true;
    render();
    writeUrl('replace');
    toast('已清除全部筛选');
  }

  /* ---------- 移动筛选 sheet ---------- */

  function openSheet() {
    fpanel.classList.add('is-open');
    ftoggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    scrim.hidden = false;
    requestAnimationFrame(function () { scrim.classList.add('is-in'); });
    var first = fpanel.querySelector('select');
    if (first) first.focus({ preventScroll: true });
  }

  function closeSheet(restore) {
    if (!fpanel.classList.contains('is-open')) return;
    fpanel.classList.remove('is-open');
    ftoggle.setAttribute('aria-expanded', 'false');
    if (!st.openId) {
      scrim.classList.remove('is-in');
      window.setTimeout(function () { if (!st.openId) scrim.hidden = true; }, 260);
      document.body.classList.remove('is-locked');
    }
    if (restore !== false) ftoggle.focus();
  }

  /* ---------- 键盘 ---------- */

  function isTyping(el) {
    if (!el) return false;
    var t = el.tagName;
    return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable;
  }

  function rowButtons() {
    return Array.prototype.slice.call(rowsEl.querySelectorAll('.idlink'));
  }

  function moveFocus(btn, delta) {
    var list = rowButtons(), i = list.indexOf(btn), next = i + delta;
    if (next < 0) { qInput.focus(); return; }
    if (next >= list.length) next = list.length - 1;
    if (list[next]) list[next].focus();
  }

  document.addEventListener('keydown', function (e) {
    var key = e.key;

    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === 'k') {
      e.preventDefault();
      qInput.focus();
      qInput.select();
      return;
    }
    if (key === '/' && !isTyping(e.target)) {
      e.preventDefault();
      qInput.focus();
      qInput.select();
      return;
    }
    if (key === 'Escape') {
      if (fpanel.classList.contains('is-open')) { closeSheet(); return; }
      if (st.openId) { close_(); return; }
      if (st.q) { qInput.value = ''; setFilter('q', ''); qClear.hidden = true; }
    }
  });

  qInput.addEventListener('input', function () {
    qClear.hidden = !qInput.value;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(function () {
      setFilter('q', qInput.value.trim().toLowerCase());
    }, 120);
  });

  qInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      var first = rowButtons()[0];
      if (first) { e.preventDefault(); first.focus(); }
    } else if (e.key === 'Enter') {
      var first2 = rowButtons()[0];
      if (first2) { e.preventDefault(); open_(first2.dataset.open, { trigger: first2 }); }
    }
  });

  qClear.addEventListener('click', function () {
    qInput.value = '';
    qClear.hidden = true;
    setFilter('q', '');
    qInput.focus();
  });

  rowsEl.addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    st.lastFocus = e.target.closest('.idlink') || null;
    open_(tr.dataset.id);
  });

  rowsEl.addEventListener('keydown', function (e) {
    var btn = e.target.closest('.idlink');
    if (!btn) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus(btn, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveFocus(btn, -1); }
    else if (e.key === 'Home') { e.preventDefault(); var b = rowButtons(); if (b[0]) b[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); var b2 = rowButtons(); if (b2.length) b2[b2.length - 1].focus(); }
  });

  railList.addEventListener('click', function (e) {
    var btn = e.target.closest('.rail-item');
    if (btn) setFilter('g', btn.dataset.g);
  });
  railAll.addEventListener('click', function () {
    setFilter('g', '');
    var first = railList.querySelector('.rail-item');
    if (first && window.matchMedia('(max-width: 960px)').matches) railAll.scrollIntoView({ block: 'nearest', inline: 'start' });
  });

  fGroup.addEventListener('change', function () { setFilter('g', fGroup.value); });
  fPrio.addEventListener('change', function () { setFilter('p', fPrio.value); });
  fStatus.addEventListener('change', function () { setFilter('s', fStatus.value); });
  fCat.addEventListener('change', function () { setFilter('c', fCat.value); });
  fP0.addEventListener('click', function () {
    setFilter('p', st.p === 'P0' ? '' : 'P0');
  });
  fReset.addEventListener('click', resetAll);

  ftoggle.addEventListener('click', function () {
    if (fpanel.classList.contains('is-open')) closeSheet();
    else openSheet();
  });
  fdone.addEventListener('click', function () { closeSheet(); });

  pgPrev.addEventListener('click', function () { goPage(st.page - 1); });
  pgNext.addEventListener('click', function () { goPage(st.page + 1); });
  pgNums.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pg]');
    if (b) goPage(parseInt(b.dataset.pg, 10));
  });

  function goPage(n) {
    var vs = visibleSlice();
    if (n < 1 || n > vs.pages) return;
    st.page = n;
    render();
    writeUrl('replace');
    tablewrap.scrollTop = 0;
    if (window.matchMedia('(max-width: 960px)').matches) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  $('emptyReset').addEventListener('click', resetAll);
  $('emptyP0').addEventListener('click', function () {
    st.q = ''; st.g = ''; st.s = ''; st.c = ''; st.p = 'P0'; st.page = 1;
    qInput.value = '';
    qClear.hidden = true;
    render(); writeUrl('replace');
  });
  $('emptyGroup').addEventListener('click', function () {
    resetAll();
    var first = railList.querySelector('.rail-item');
    if (first) first.focus();
  });

  dClose.addEventListener('click', function () { close_(); });
  scrim.addEventListener('click', function () {
    if (fpanel.classList.contains('is-open')) closeSheet();
    else if (st.openId) close_();
  });
  dCopy.addEventListener('click', copyLink);
  dPrev.addEventListener('click', function () { step(-1); });
  dNext.addEventListener('click', function () { step(1); });

  drawer.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = drawer.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- 前进后退 ---------- */

  // popstate 与 hashchange 会同时触发，且先后顺序不固定：推迟一帧，等地址栏落定再判断，
  // 否则可能出现「先开后关」的竞态，退回列表态。
  function syncFromLocation() {
    window.requestAnimationFrame(function () {
      var h = decodeURIComponent((window.location.hash || '').replace(/^#/, '')).toLowerCase();
      if (h && BY_ID[h]) {
        if (h !== st.openId.toLowerCase()) open_(BY_ID[h].id, { push: false });
      } else if (!h && st.openId) {
        close_({ write: false, restore: false });
      }
    });
  }

  window.addEventListener('popstate', syncFromLocation);
  window.addEventListener('hashchange', syncFromLocation);

  /* ---------- 调试/验收钩子 ---------- */

  window.REG_CONSOLE = {
    state: st,
    items: ITEMS,
    render: render,
    open: function (id) { open_(id); },
    close: function () { close_(); },
    filter: function (k, v) { setFilter(k, v); }
  };

  /* ---------- 启动 ---------- */

  readUrl();
  renderStats();
  render();
  if (st.openId) open_(st.openId, { push: false });
  document.documentElement.classList.add('is-ready');
})();
