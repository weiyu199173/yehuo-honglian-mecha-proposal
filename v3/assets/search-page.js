/* 搜索页：清单 + 按卷分片，输入后再请求；0 外部请求。 */
(() => {
  'use strict';
  const doc = document;
  const input = doc.getElementById('q');
  const state = doc.getElementById('search-state');
  const list = doc.getElementById('search-hits');
  if (!input || !state || !list) return;

  let manifest = null;
  let loaded = [];
  let loading = null;
  let timer = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const mark = (text, q) => {
    const raw = String(text == null ? '' : text);
    const idx = raw.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return esc(raw);
    return esc(raw.slice(0, idx)) + '<mark>' + esc(raw.slice(idx, idx + q.length)) + '</mark>' + esc(raw.slice(idx + q.length));
  };

  const loadShards = async () => {
    if (loading) return loading;
    loading = (async () => {
      if (!manifest) {
        const res = await fetch('search/manifest.json');
        manifest = await res.json();
      }
      const results = await Promise.all(manifest.shards.map(async (shard) => {
        const res = await fetch(shard.url);
        return res.json();
      }));
      loaded = results.flatMap((r, i) => r.items.map((item) => ({ ...item, shard: manifest.shards[i].label })));
      return loaded;
    })();
    return loading;
  };

  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) {
      list.innerHTML = '';
      state.textContent = '至少输入 2 个字符 · 0 个分片载入';
      return;
    }
    state.textContent = '正在载入分片…';
    try {
      const items = await loadShards();
      const hits = items.filter((item) => (item.t + ' ' + item.m + ' ' + item.k).toLowerCase().includes(q.toLowerCase()));
      state.textContent = `已载入 ${manifest.shards.length} 个分片 / ${items.length} 条 · 命中 ${hits.length} 条`;
      list.innerHTML = hits.slice(0, 60).map((item) => (
        `<a class="search-hit" href="${esc(item.h)}" data-nav>
          <span class="k">${esc(item.k)}</span>
          <span>${mark(item.t, q)}</span>
          <span class="m">${esc(item.m)} · ${esc(item.shard)}</span>
        </a>`
      )).join('');
    } catch (err) {
      state.textContent = '分片载入失败 · 请通过本地静态服务器打开（file:// 不支持 fetch）';
    }
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, 180);
  });
  const initial = new URLSearchParams(location.search).get('q');
  if (initial) {
    input.value = initial;
    run();
  }
  input.focus();
})();
