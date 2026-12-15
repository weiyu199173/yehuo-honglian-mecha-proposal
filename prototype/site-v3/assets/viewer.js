/* 图位 / 整机 / 图表：进入视口后按需加载。
   图版 = 本地 SVG 图版；整机 = 内联 2.5D（assembly.js，CSS 3D，无 WebGL）；
   图表 = YHCharts（assets/charts/）。首屏不请求以上资产。 */
(() => {
  'use strict';
  if (window.YHHLSlots) return;
  const doc = document;
  const $ = (sel, el = doc) => el.querySelector(sel);
  const $$ = (sel, el = doc) => Array.from(el.querySelectorAll(sel));

  const loadCss = (href, key) => new Promise((resolve) => {
    const old = doc.querySelector(`link[data-${key}]`);
    if (old) { resolve(); return; }
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset[key] = '1';
    link.onload = () => resolve();
    link.onerror = () => resolve();
    doc.head.appendChild(link);
  });
  const scriptLoads = {};
  const loadScript = (src, key) => {
    if (scriptLoads[key]) return scriptLoads[key];
    if (doc.querySelector(`script[data-${key}]`)) { scriptLoads[key] = Promise.resolve(); return scriptLoads[key]; }
    scriptLoads[key] = new Promise((resolve, reject) => {
      const s = doc.createElement('script');
      s.src = src;
      s.defer = true;
      s.dataset[key] = '1';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(src));
      doc.body.appendChild(s);
    });
    return scriptLoads[key];
  };

  function loadImage(slot) {
    const src = slot.dataset.src;
    if (!src || slot.querySelector('img')) return;
    const img = doc.createElement('img');
    img.alt = slot.dataset.alt || slot.dataset.label || '设计图版';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('load', () => {
      slot.classList.add('is-loaded');
      const tip = $('[data-slot-state]', slot);
      if (tip) tip.textContent = '已载入 · SVG';
    });
    img.addEventListener('error', () => {
      const tip = $('[data-slot-state]', slot);
      if (tip) tip.textContent = '资产未就位';
    });
    img.src = src;
    $('.slot-body', slot).appendChild(img);
  }

  const MODEL_TPL = `
  <div class="ya">
    <div class="ya-stage" data-ya-stage tabindex="0" role="group"
      aria-label="BA-A 整机 2.5D 分层演示：拖动或方向键旋转，加减键调整爆炸，L 标注，F 降级">
      <div class="ya-scene"><div class="ya-asm" data-ya-asm></div></div>
      <div class="ya-hots" data-ya-hots></div>
      <div class="ya-flat" data-ya-flat-view>
        <div class="ya-flat-head">降级预览 / 2.5D 平铺 · 无 WebGL · 信息不丢失</div>
        <div class="ya-flat-grid" data-ya-flat-grid></div>
      </div>
      <div class="ya-ui">
        <div class="tl">AXONOMETRIC / 2.5D<br><b>EXPLODE <span data-ya-explode-ui>55</span>%</b></div>
        <div class="tr"><span>CSS 3D</span><span>0 WEBGL</span><span>0 外链</span></div>
        <div class="br">
          <button class="ya-turn" type="button" data-ya-turn="left" aria-label="向左旋转">←</button>
          <button class="ya-turn" type="button" data-ya-turn="up" aria-label="向上俯仰">↑</button>
          <button class="ya-turn" type="button" data-ya-turn="down" aria-label="向下俯仰">↓</button>
          <button class="ya-turn" type="button" data-ya-turn="right" aria-label="向右旋转">→</button>
        </div>
      </div>
    </div>
    <div class="ya-panel">
      <div class="ya-detail" data-ya-detail></div>
      <div class="ya-ctl">
        <div class="ya-hlist" data-ya-hlist role="group" aria-label="热点列表"></div>
        <div class="ya-row is-seg"><label>视角</label>
          <button class="ya-btn" type="button" data-ya-view="front" aria-pressed="false">正视</button>
          <button class="ya-btn" type="button" data-ya-view="side" aria-pressed="false">侧视</button>
          <button class="ya-btn" type="button" data-ya-view="iso" aria-pressed="true">等轴</button>
        </div>
        <div class="ya-row"><label>爆炸</label>
          <input type="range" min="0" max="100" value="55" data-ya-explode aria-label="爆炸程度">
          <output data-ya-explode-out>55</output>
        </div>
        <div class="ya-row is-seg">
          <button class="ya-btn" type="button" data-ya-labels aria-pressed="false">热点标注</button>
          <button class="ya-btn" type="button" data-ya-flat aria-pressed="false">降级预览</button>
          <button class="ya-btn" type="button" data-ya-reset>重置</button>
        </div>
        <p class="ya-src">图层 08 · 热点 10 · CSS 3D + 内联 SVG<br>V = 基线 / 可复算；E = 估算 / 待验证</p>
      </div>
    </div>
  </div>`;

  async function loadModel(slot) {
    const body = $('.slot-body', slot);
    if (!body || body.dataset.modelReady) return;
    body.dataset.modelReady = '1';
    body.classList.add('is-model');
    body.innerHTML = MODEL_TPL;
    if (slot.dataset.compact) $('.ya', body).classList.add('is-compact');
    loadCss('assets/assembly.css', 'assembly');
    try {      await loadScript('assets/assembly.js', 'assembly');
      if (window.YHHLAssembly) {
        window.YHHLAssembly.init(body, {
          view: slot.dataset.view || 'iso',
          explode: slot.dataset.explode == null ? 0.55 : Number(slot.dataset.explode)
        });
        const tip = $('[data-slot-state]', slot);
        if (tip) tip.textContent = '已载入 · CSS 3D';
      }
    } catch (e) {
      body.innerHTML = '<p class="slot-skel"><b>整机演示未载入</b><small>本地脚本缺失，正文不受影响</small></p>';
    }
  }

  const CHART_SPECS = {
    mass: () => ({
      type: 'bar', unit: 'kg', max: 140, total: 127, labelWidth: 96,
      items: (window.YH_DATA.mass.items || []).map((d) => ({ label: d.label, value: d.value, status: d.status, color: d.color }))
    }),
    power: () => ({
      type: 'line', xMax: 2.2, yMax: 8, xLabel: '电功率 / kW', yLabel: '续航 / h',
      points: window.YH_DATA.power.points,
      note: '3.0 kWh 包 / 2.7 kWh 可用（90% DoD，E）；续航 = 可用能量 ÷ 模式功率。'
    }),
    cost: () => ({
      type: 'range', unit: '万元', items: window.YH_DATA.cost.structure
    }),
    risk: () => ({
      type: 'bar', unit: '分', max: 25, labelWidth: 92,
      items: (window.YH_DATA.risks || []).map((r) => ({
        label: r.id, value: r.l * r.i, status: r.status, color: r.l >= 4 ? 'ember' : 'flame'
      }))
    })
  };

  function chartSpec(key) {
    const fn = CHART_SPECS[key];
    if (!fn || !window.YH_DATA) return null;
    try { return fn(); } catch (e) { return null; }
  }

  function mountChart(el) {
    if (el.dataset.chartReady) return;
    if (!window.YHCharts || !window.YH_DATA) return;
    const spec = chartSpec(el.dataset.chart);
    if (!spec) return;
    el.dataset.chartReady = '1';
    const title = el.dataset.title || '';
    const sub = el.dataset.sub || '';
    const note = el.dataset.note || '';
    el.innerHTML = `
      <div class="yh-chart" role="img" aria-label="${title}。${note}">
        <div class="yh-chart__head"><div class="yh-chart__title">${title}</div><div class="yh-chart__sub mono">${sub}</div></div>
        <div class="yh-chart__legend"><span class="yh-legend v"><i></i>V 已核</span><span class="yh-legend e"><i></i>E 估算</span></div>
        <div class="yh-chart__body"></div>
        <div class="yh-chart__foot">${note}</div>
      </div>`;
    if (window.YHCharts) window.YHCharts.mount($('.yh-chart__body', el), spec);
  }

  async function loadCharts(slots) {
    await loadCss('assets/charts/charts.css', 'charts');
    try {
      await loadScript('assets/charts/chart-data.js', 'chartdata');
      await loadScript('assets/charts/charts.js', 'charts');
      slots.forEach((el) => mountChart(el));
    } catch (e) {
      slots.forEach((el) => {
        if (!el.dataset.chartReady) el.innerHTML = '<p class="chart-fail">图表组件未载入；数值仍以正文表格为准。</p>';
      });
    }
  }

  function observe(elements, rootMargin, cb) {
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) { cb(elements); return; }
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!hit.length) return;
      hit.forEach((el) => io.unobserve(el));
      cb(hit);
    }, { rootMargin });
    elements.forEach((el) => io.observe(el));
  }

  function init() {
    const slots = $$('[data-slot]').filter((s) => !s.dataset.ready);
    slots.forEach((slot) => { slot.dataset.ready = '1'; });
    observe(slots, '240px 0px', (hit) => {
      hit.forEach((slot) => {
        if (slot.dataset.slot === 'figure') loadImage(slot);
        if (slot.dataset.slot === 'model') loadModel(slot);
      });
    });
    const charts = $$('[data-chart]');
    observe(charts, '320px 0px', () => { loadCharts(charts); });
  }

  window.YHHLSlots = { init };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
