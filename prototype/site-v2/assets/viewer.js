/* 图位 / 3D·2.5D 演示位：占位与懒加载。资产到位后只改 data-src / data-model。
   无第三方依赖；2.5D 为 canvas 线框，不占用 WebGL 上下文。 */
(() => {
  'use strict';
  if (window.YHHLSlots) return;
  const doc = document;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function loadImage(slot) {
    const src = slot.dataset.src;
    if (!src || slot.querySelector('img')) return;
    const img = doc.createElement('img');
    img.alt = slot.dataset.alt || slot.dataset.label || '设计图版';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('load', () => {
      slot.classList.add('is-loaded');
      const tip = slot.querySelector('[data-slot-state]');
      if (tip) tip.textContent = '已载入';
    });
    img.addEventListener('error', () => {
      const tip = slot.querySelector('[data-slot-state]');
      if (tip) tip.textContent = '资产未就位';
    });
    img.src = src;
    slot.querySelector('.slot-body').appendChild(img);
  }

  function init2d(slot) {
    const canvas = slot.querySelector('canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let angle = -0.6;
    let raf = 0;
    let visible = false;
    let dragging = false;
    let lastX = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      draw();
    };

    const project = (p) => {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const x = p[0] * cos - p[2] * sin;
      const z = p[0] * sin + p[2] * cos;
      return [x + z * 0.42, p[1] + z * 0.3];
    };

    const skeleton = () => {
      const s = [[0, -120, 0], [0, -50, 0], [0, 20, 0]];
      const arms = [[-54, -84, 0], [-92, -18, 0], [-104, 44, 0], [54, -84, 0], [92, -18, 0], [104, 44, 0]];
      const legs = [[-24, 24, 0], [-32, 92, 0], [-36, 150, 0], [24, 24, 0], [32, 92, 0], [36, 150, 0]];
      const pack = [[-30, -60, -22], [30, -60, -22], [30, -6, -22], [-30, -6, -22]];
      return { s, arms, legs, pack };
    };

    const draw = () => {
      const w = canvas.width, h = canvas.height;
      if (!w || !h) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2 + 8 * dpr);
      const k = Math.min(w / 460, h / 340);
      ctx.scale(k, k);
      ctx.lineWidth = 1 / k;
      ctx.strokeStyle = 'rgba(236,233,227,.38)';
      ctx.fillStyle = 'rgba(216,32,43,.9)';

      // 地面环
      ctx.strokeStyle = 'rgba(141,147,155,.22)';
      for (let i = 0; i < 3; i++) {
        const r = 130 + i * 34;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
          const p = project([Math.cos(a) * r, 168, Math.sin(a) * r]);
          a ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
        }
        ctx.stroke();
      }

      const sk = skeleton();
      const line = (a, b) => {
        const pa = project(a), pb = project(b);
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
      };
      ctx.strokeStyle = 'rgba(236,233,227,.5)';
      ctx.beginPath();
      for (let i = 0; i < sk.s.length - 1; i++) line(sk.s[i], sk.s[i + 1]);
      for (let i = 0; i < 3; i++) {
        line(sk.s[0], sk.arms[i]);
        line(sk.arms[i], sk.arms[i + 1]);
        line(sk.arms[i + 1], sk.arms[i + 2]);
        line(sk.s[2], sk.legs[i]);
        line(sk.legs[i], sk.legs[i + 1]);
        line(sk.legs[i + 1], sk.legs[i + 2]);
      }
      for (let i = 0; i < 3; i++) line(sk.s[i], sk.pack[i]);
      line(sk.pack[3], sk.pack[0]);
      // 胸廓与头
      const torso = [[-46, -84, 0], [46, -84, 0], [24, 24, 0], [-24, 24, 0]];
      for (let i = 0; i < 4; i++) line(torso[i], torso[(i + 1) % 4]);
      const head = project([0, -112, 0]);
      ctx.beginPath();
      ctx.arc(head[0], head[1], 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.stroke();

      // 关节点与朝向
      const nodes = [sk.s[0], sk.s[1], sk.s[2], sk.arms[0], sk.arms[3], sk.legs[0], sk.legs[3]];
      nodes.forEach((n) => {
        const p = project(n);
        ctx.beginPath();
        ctx.arc(p[0], p[1], 2.4 / k, 0, Math.PI * 2);
        ctx.fill();
      });
      const tip = project([0, -140, 0]);
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 6 / k, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,59,48,.8)';
      ctx.stroke();
      ctx.restore();
    };

    const tick = () => {
      if (!visible) return;
      if (!reduced) {
        angle += 0.0042;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf) return;
      tick();
      const io = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) {
          resize();
          if (reduced) draw();
        }
      }, { threshold: 0.1 });
      io.observe(canvas);
    };

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      angle += (e.clientX - lastX) * 0.008;
      lastX = e.clientX;
      draw();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        angle += (e.key === 'ArrowRight' ? 1 : -1) * 0.16;
        draw();
      }
    });
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '整机 2.5D 线框演示位：左右方向键旋转，拖动可旋转。正式 3D 模型资产未接入。');
    window.addEventListener('resize', resize);
    resize();
    start();
  }

  function init() {
    doc.querySelectorAll('[data-slot]').forEach((slot) => {
      if (slot.dataset.ready) return;
      slot.dataset.ready = '1';
      if (slot.dataset.slot === 'figure') loadImage(slot);
      if (slot.dataset.slot === 'model') init2d(slot);
      const btn = slot.querySelector('[data-load-model]');
      if (btn) {
        btn.addEventListener('click', () => {
          const state = slot.querySelector('[data-slot-state]');
          if (state) state.textContent = '模型管线待接入 · 已记录';
          slot.dispatchEvent(new CustomEvent('yhhl:load-model', { bubbles: true, detail: { src: slot.dataset.model } }));
        });
      }
    });
  }

  window.YHHLSlots = { init };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
