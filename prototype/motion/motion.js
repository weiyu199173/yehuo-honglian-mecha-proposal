/* 业火红莲 · 动效运行时 v0.1（建议稿）
   无第三方依赖、无外部请求；只用 Web Animations API。
   设计前提：
   1) 内容默认可见，动效只做增强 —— 脚本不跑也读得通；
   2) 时长一律取 CSS 令牌 --mt-1..8（80–480ms），不写字面量；
   3) 三级模式 full / reduced / off，reduced 只留 opacity ≤120ms；
   4) 每次镜头都记 planned 与 actual，供验收脚本对表。 */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const qs = (s, el = doc) => el.querySelector(s);
  const qsa = (s, el = doc) => Array.from(el.querySelectorAll(s));
  const params = new URLSearchParams(location.search);
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const css = (n, fb) => {
    const v = getComputedStyle(root).getPropertyValue(n).trim();
    return v || fb;
  };
  const ms = (n, fb) => parseFloat(css(n, fb)) || fb;

  const TOKENS = {};
  for (let i = 1; i <= 8; i++) TOKENS[i] = ms('--mt-' + i, [80, 120, 160, 200, 240, 320, 400, 480][i - 1]);
  const EASE = {
    out: 'cubic-bezier(.16,.84,.24,1)',
    io: 'cubic-bezier(.62,.02,.2,1)',
    blade: 'cubic-bezier(.7,0,.2,1)',
    snap: 'cubic-bezier(.2,0,0,1)'
  };
  const RISE = ms('--mt-rise', 12);

  const state = {
    mode: 'full',
    auto: true,
    fps: 0,
    running: [],
    log: [],
    watchdogFired: false,
    lastShot: null
  };

  /* ---------- 模式 ---------- */
  function setMode(next, reason = 'manual') {
    if (!['full', 'reduced', 'off'].includes(next)) next = 'full';
    if (state.mode === next) return;
    state.mode = next;
    root.dataset.motion = next;
    paintHud();
    logEvent({ type: 'mode', mode: next, reason });
    doc.dispatchEvent(new CustomEvent('motion:mode', { detail: { mode: next, reason } }));
  }

  function autoMode(reason = 'init') {
    state.auto = true;
    setMode(mq.matches ? 'reduced' : 'full', reason);
  }

  /* ---------- 元素状态 ---------- */
  function commit(el, frames) {
    const last = frames[frames.length - 1] || {};
    el.style.opacity = last.opacity != null ? last.opacity : '';
    el.style.transform = last.transform != null ? last.transform : '';
    el.style.filter = last.filter != null ? last.filter : '';
    el.style.willChange = '';
  }

  function prime(el, o = {}) {
    if (!el || state.mode === 'off') return el;
    const y = o.y != null ? o.y : RISE;
    el.style.opacity = 0;
    el.style.transform = `translate3d(0,${y}px,0)` + (o.scale ? ` scale(${o.scale})` : '');
    if (o.blur) el.style.filter = `blur(${o.blur}px)`;
    el.style.willChange = 'opacity, transform';
    return el;
  }

  function release(el) {
    if (!el) return;
    el.style.opacity = '';
    el.style.transform = '';
    el.style.filter = '';
    el.style.willChange = '';
  }

  /* ---------- 镜头构件（返回“步骤描述”，不立刻执行） ---------- */
  function enter(el, o = {}) {
    const y = o.y != null ? o.y : RISE;
    const from = `translate3d(0,${y}px,0)` + (o.scale ? ` scale(${o.scale})` : '');
    const kf = [
      { opacity: o.from != null ? o.from : 0, transform: from },
      { opacity: 1, transform: o.to || 'none' }
    ];
    if (o.blur) { kf[0].filter = `blur(${o.blur}px)`; kf[1].filter = 'blur(0px)'; }
    return { el, kf, token: o.token || 4, ease: o.ease || 'out', at: o.at || 0 };
  }

  function out(el, o = {}) {
    const to = o.to || `translate3d(0,${o.y != null ? -o.y : -8}px,0)`;
    return {
      el,
      kf: [{ opacity: o.from != null ? o.from : 1, transform: 'none' }, { opacity: o.to_opacity != null ? o.to_opacity : 0, transform: to }],
      token: o.token || 3,
      ease: o.ease || 'io',
      at: o.at || 0
    };
  }

  function fade(el, o = {}) {
    return {
      el,
      kf: [{ opacity: o.from != null ? o.from : 0 }, { opacity: o.to != null ? o.to : 1 }],
      token: o.token || 4,
      ease: o.ease || 'io',
      at: o.at || 0
    };
  }

  function move(el, o = {}) {
    return {
      el,
      kf: [{ transform: o.from || 'none' }, { transform: o.to || 'none' }],
      token: o.token || 5,
      ease: o.ease || 'out',
      at: o.at || 0
    };
  }

  /* ---------- 执行 ---------- */
  function durationOf(token) {
    const d = TOKENS[token] || TOKENS[4];
    return state.mode === 'reduced' ? Math.min(d, 120) : d;
  }

  function reducedFrames(kf) {
    const first = kf.find((k) => k.opacity != null);
    const last = [...kf].reverse().find((k) => k.opacity != null);
    if (!first && !last) return null; // 纯位移/形变镜头：reduced 下整段略过
    return [
      { opacity: first ? first.opacity : 0 },
      { opacity: last ? last.opacity : 1 }
    ];
  }

  function runStep(step) {
    const el = step.el;
    if (!el) return { finished: Promise.resolve(), duration: 0, cancel() {} };
    if (state.mode === 'off') {
      commit(el, step.kf); // off：直接写终态，不创建动画
      return { finished: Promise.resolve(), duration: 0, cancel() {} };
    }
    const dur = durationOf(step.token);
    const delay = state.mode === 'reduced' ? 0 : (step.at || 0);
    const frames = state.mode === 'reduced' ? reducedFrames(step.kf) : step.kf;
    if (!frames) { release(el); return { finished: Promise.resolve(), duration: dur, cancel() {} }; }
    const anim = el.animate(frames, {
      duration: dur,
      delay,
      easing: EASE[step.ease] || step.ease,
      fill: 'both'
    });
    const rec = { anim, el, frames };
    state.running.push(rec);
    const finished = anim.finished
      .then(() => {
        commit(el, frames);
        anim.cancel();
        const i = state.running.indexOf(rec);
        if (i > -1) state.running.splice(i, 1);
      })
      .catch(() => {});
    return { finished, duration: dur, cancel() { try { anim.cancel(); } catch (e) {} } };
  }

  function stop() {
    state.running.slice().forEach((r) => {
      try { r.anim.cancel(); } catch (e) {}
      commit(r.el, r.frames);
    });
    state.running.length = 0;
  }

  function play(name, steps, o = {}) {
    stop();
    const t0 = performance.now();
    let planned = 0;
    const anims = steps.map((s) => {
      const delay = state.mode === 'reduced' || state.mode === 'off' ? 0 : (s.at || 0);
      planned = Math.max(planned, delay + durationOf(s.token));
      return runStep(s);
    });
    state.lastShot = { name, planned };
    hudShot(name, planned, 0);
    const done = Promise.all(anims.map((a) => a.finished)).then(() => {
      const actual = Math.round(performance.now() - t0);
      const over = actual > planned * 1.1 + 33; // 短镜头按 2 帧容差（60fps 下 1 帧 ≈ 17ms）
      const rec = { name, planned, actual, mode: state.mode, over };
      logEvent(Object.assign({ type: 'shot' }, rec));
      hudShot(name, planned, actual, over);
      doc.dispatchEvent(new CustomEvent('motion:shot', { detail: rec }));
      return rec;
    });
    return done;
  }

  /* ---------- HUD / 日志 ---------- */
  const logEl = () => qs('[data-log]');

  function logEvent(e) {
    state.log.push(Object.assign({ t: Math.round(performance.now()) }, e));
    const box = logEl();
    if (box) {
      const line = doc.createElement('li');
      line.className = 'lg';
      line.innerHTML = e.type === 'shot'
        ? `<b>${e.name}</b> ${e.planned}→${e.actual}ms${e.over ? ' <em>over</em>' : ''}`
        : `<b>${e.type}</b> ${e.mode}${e.reason ? ' · ' + e.reason : ''}`;
      box.prepend(line);
      while (box.children.length > 6) box.lastElementChild.remove();
    }
  }

  function paintHud() {
    qsa('[data-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
    });
    const m = qs('[data-hud="mode"]');
    if (m) m.textContent = state.mode;
  }

  function hudShot(name, planned, actual, over) {
    const s = qs('[data-hud="shot"]');
    if (!s) return;
    s.textContent = actual
      ? `${name} ${actual}/${planned}ms`
      : `${name} ${planned}ms`;
    s.parentElement.classList.toggle('is-warn', !!over);
  }

  function hudFps() {
    const f = qs('[data-hud="fps"]');
    if (f) f.textContent = state.fps;
  }

  /* ---------- 帧率 ---------- */
  let lastT = 0;
  let ema = 16.7;
  let rafId = 0;
  let lowSince = 0;

  function frame(t) {
    if (lastT) {
      const dt = t - lastT;
      if (dt > 0 && dt < 500) ema = ema * 0.88 + dt * 0.12;
    }
    lastT = t;
    const fps = Math.round(1000 / ema);
    if (fps !== state.fps) { state.fps = fps; hudFps(); }
    // 看门狗：镜头进行中持续 < 42fps，降级一次并记录原因
    if (state.mode === 'full' && state.running.length) {
      if (ema > 24) {
        lowSince = lowSince || t;
        if (t - lowSince > 600 && !state.watchdogFired) {
          state.watchdogFired = true;
          setMode('reduced', 'fps');
        }
      } else {
        lowSince = 0;
      }
    } else {
      lowSince = 0;
    }
    rafId = requestAnimationFrame(frame);
  }

  function startFps() {
    if (rafId) return;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function pauseFps() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastT = 0;
  }

  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pauseFps();
    else startFps();
  });

  /* ---------- 交互绑定 ---------- */
  function bindHud() {
    qsa('[data-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        state.auto = false;
        setMode(b.dataset.mode, 'user');
      });
    });
    qsa('[data-act="replay"]').forEach((b) => {
      b.addEventListener('click', () => fireReplay());
    });
    doc.addEventListener('keydown', (e) => {
      if (e.target.matches('input,textarea,select')) return;
      const k = e.key.toLowerCase();
      if (k === 'r') { e.preventDefault(); fireReplay(); }
      if (k === 'escape') doc.dispatchEvent(new CustomEvent('motion:skip'));
    });
    mq.addEventListener('change', (e) => {
      if (state.auto) setMode(e.matches ? 'reduced' : 'full', 'prefers-reduced-motion');
    });
  }

  function fireReplay() {
    doc.dispatchEvent(new CustomEvent('motion:replay'));
  }

  /* ---------- 启动 ---------- */
  root.dataset.motion = params.get('motion') || (mq.matches ? 'reduced' : 'full');
  state.mode = root.dataset.motion;
  if (params.get('motion')) state.auto = false;

  // ?nograin=1 关闭颗粒层，用于量化混色层的帧成本（见 tools/measure.mjs）
  if (params.has('nograin')) doc.querySelectorAll('.grain').forEach((g) => g.remove());

  const api = {
    tokens: TOKENS,
    ease: EASE,
    rise: RISE,
    enter, out, fade, move,
    play, stop, prime, release,
    setMode, autoMode,
    get mode() { return state.mode; },
    get fps() { return state.fps; },
    get log() { return state.log; },
    get last() { return state.lastShot; },
    replay: fireReplay
  };
  window.MOTION = api;
  window.__MOTION_LOG = state.log;

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', () => { paintHud(); bindHud(); startFps(); });
  } else {
    paintHud(); bindHud(); startFps();
  }
})();
