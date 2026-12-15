/* 业火红莲 · AT 体验语言原型
   原创 WebGL2 / DOM 运行时。无第三方依赖、无外部请求。
   暴露 window.AT 供内页与后续页面复用。 */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const $ = (sel, el = doc) => el.querySelector(sel);
  const $$ = (sel, el = doc) => Array.from(el.querySelectorAll(sel));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = window.matchMedia('(pointer: fine)');
  let reduced = reducedMQ.matches || root.classList.contains('reduce-motion');
  const params = new URLSearchParams(location.search);
  const fixedQuality = params.has('hq');
  const pageName = body.dataset.atPage || 'home';
  const moodName = body.dataset.atMood || (pageName === 'inner' ? 'cool' : 'forge');
  const TAU = Math.PI * 2;

  body.setAttribute('aria-busy', 'true');

  /* ---------- 矩阵 ---------- */

  function perspective(out, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function lookAt(out, eye, center, up) {
    let z0 = eye[0] - center[0], z1 = eye[1] - center[1], z2 = eye[2] - center[2];
    let len = 1 / Math.hypot(z0, z1, z2);
    z0 *= len; z1 *= len; z2 *= len;
    let x0 = up[1] * z2 - up[2] * z1;
    let x1 = up[2] * z0 - up[0] * z2;
    let x2 = up[0] * z1 - up[1] * z0;
    len = Math.hypot(x0, x1, x2);
    if (!len) { x0 = 0; x1 = 0; x2 = 0; } else { len = 1 / len; x0 *= len; x1 *= len; x2 *= len; }
    const y0 = z1 * x2 - z2 * x1;
    const y1 = z2 * x0 - z0 * x2;
    const y2 = z0 * x1 - z1 * x0;
    out[0] = x0; out[1] = y0; out[2] = z0; out[3] = 0;
    out[4] = x1; out[5] = y1; out[6] = z1; out[7] = 0;
    out[8] = x2; out[9] = y2; out[10] = z2; out[11] = 0;
    out[12] = -(x0 * eye[0] + x1 * eye[1] + x2 * eye[2]);
    out[13] = -(y0 * eye[0] + y1 * eye[1] + y2 * eye[2]);
    out[14] = -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]);
    out[15] = 1;
    return out;
  }

  function multiply(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
    out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  }

  /* ---------- WebGL 场景 ---------- */

  const VERT_BG = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FRAG_BG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uMood;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p);

  vec3 ember = mix(vec3(1.0, 0.36, 0.08), vec3(0.36, 0.82, 0.92), uMood * 0.8);
  vec3 col = vec3(0.016, 0.018, 0.026);

  float coreGlow = exp(-r * 2.4);
  col += ember * coreGlow * (0.08 + 0.025 * sin(uTime * 0.35));

  float cool = smoothstep(0.95, 0.12, length(p - vec2(0.44, 0.30)));
  col += vec3(0.02, 0.09, 0.12) * cool * 0.55;

  float warm = smoothstep(1.05, 0.05, length(p - vec2(-0.55, -0.55)));
  col += mix(vec3(0.14, 0.035, 0.012), vec3(0.09, 0.02, 0.035), uMood) * warm * 0.85;

  float grain = hash(gl_FragCoord.xy + fract(uTime) * 137.0);
  col += (grain - 0.5) * 0.018;

  col *= 1.0 - 0.035 * step(0.5, fract(uv.y * uRes.y * 0.5));
  col *= smoothstep(1.18, 0.22, r);

  outColor = vec4(col, 1.0);
}`;

  const VERT_PARTICLES = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aSeed;
layout(location = 1) in float aSize;
layout(location = 2) in float aTint;
uniform mat4 uVp;
uniform float uTime;
uniform float uProgress;
uniform float uPixel;
out float vTint;
out float vFade;

void main() {
  float t = uTime * (0.035 + aSeed.x * 0.065);
  float angle = aSeed.y * 6.28318 + t * 2.2 + aSeed.z * 3.0;
  float radius = 2.2 + aSeed.z * 9.2 + sin(t * 2.1 + aSeed.x * 9.0) * 0.75;
  radius *= 1.0 + uProgress * 0.34;
  float y = mix(-5.8, 9.4, fract(aSeed.x + uTime * 0.005 + aSeed.z * 0.31));
  vec3 pos = vec3(cos(angle) * radius, y, sin(angle) * radius * 0.70);

  vec4 clip = uVp * vec4(pos, 1.0);
  gl_Position = clip;

  float depth = clamp(1.0 - (clip.w - 7.0) / 36.0, 0.22, 1.0);
  gl_PointSize = clamp(uPixel * aSize * (26.0 / max(1.0, clip.w)), 1.0, 7.0);
  vTint = aTint;
  vFade = depth;
}`;

  const FRAG_PARTICLES = `#version 300 es
precision highp float;
in float vTint;
in float vFade;
uniform float uMood;
out vec4 outColor;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(d));
  a = pow(a, 2.1);
  vec3 ember = vec3(1.0, 0.40, 0.10);
  vec3 gold = vec3(0.88, 0.65, 0.15);
  vec3 cool = vec3(0.35, 0.82, 0.92);
  vec3 base = mix(ember, gold, vTint);
  base = mix(base, cool, uMood * 0.75);
  outColor = vec4(base, a * vFade);
}`;

  const VERT_LINES = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in float aAlpha;
uniform mat4 uVp;
uniform float uSpin;
out float vAlpha;

void main() {
  vec3 p = aPos;
  float c = cos(uSpin);
  float s = sin(uSpin);
  p.xz = mat2(c, -s, s, c) * p.xz;
  vec4 clip = uVp * vec4(p, 1.0);
  gl_Position = clip;
  vAlpha = aAlpha * clamp(1.0 - (clip.w - 8.0) / 44.0, 0.12, 1.0);
}`;

  const FRAG_LINES = `#version 300 es
precision highp float;
in float vAlpha;
uniform vec3 uColor;
uniform float uMood;
out vec4 outColor;

void main() {
  vec3 c = mix(uColor, vec3(0.35, 0.82, 0.92), uMood * 0.55);
  outColor = vec4(c, vAlpha * (1.0 - uMood * 0.26));
}`;

  class Scene {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = null;
      this.ok = false;
      this.time = 0;
      this.progress = 0;
      this.progressTarget = 0;
      this.mood = moodName === 'cool' ? 1 : 0;
      this.moodTarget = this.mood;
      this.pointerX = 0;
      this.pointerY = 0;
      this.pointerTargetX = 0;
      this.pointerTargetY = 0;
      this.dprScale = 1;
      this.dpr = 1;
      this.fps = 60;
      this.frameMs = 16.7;
      this.samples = 0;
      this.sampleSum = 0;
      this.running = false;
      this.lite = false;
      this.adaptedAt = 0;
      this.drawCalls = 0;
      this.cpuFrameMs = 0;
      this.initMs = 0;
      this.particleCount = 0;
      this.maxParticles = pageName === 'inner'
        ? (window.innerWidth < 720 ? 1100 : 2000)
        : (window.innerWidth < 720 ? 1400 : (navigator.hardwareConcurrency <= 4 ? 2200 : 3200));
      this.last = 0;
      this.raf = 0;
      this.vp = new Float32Array(16);
      this.proj = new Float32Array(16);
      this.view = new Float32Array(16);
      this._onFrame = this._onFrame.bind(this);
    }

    compile(type, src) {
      const gl = this.gl;
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error(log || 'shader compile failed');
      }
      return sh;
    }

    program(vsSrc, fsSrc) {
      const gl = this.gl;
      const vs = this.compile(gl.VERTEX_SHADER, vsSrc);
      const fs = this.compile(gl.FRAGMENT_SHADER, fsSrc);
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p) || 'program link failed');
      }
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        const name = info.name.replace(/\[0\]$/, '');
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    }

    init() {
      if (params.has('no-gl')) {
        root.classList.add('no-webgl');
        return Promise.resolve(false);
      }
      const gl = this.canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
      });
      if (!gl) {
        root.classList.add('no-webgl');
        return Promise.resolve(false);
      }
      this.gl = gl;
      const initStart = performance.now();
      try {
        this.bg = this.program(VERT_BG, FRAG_BG);
        this.particles = this.program(VERT_PARTICLES, FRAG_PARTICLES);
        this.lines = this.program(VERT_LINES, FRAG_LINES);

        this.bgVao = gl.createVertexArray();
        this.buildParticles();
        this.buildLines();
        if (params.has('lite')) {
          this.lite = true;
          this.dprScale = 0.7;
        }
        this.resize();
        this.render(0.4);
        this.ok = true;
        this.initMs = +(performance.now() - initStart).toFixed(1);
        if (gl.getExtension('WEBGL_debug_renderer_info')) {
          this.renderer = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
        } else {
          this.renderer = gl.getParameter(gl.RENDERER);
        }
        return Promise.resolve(true);
      } catch (err) {
        console.warn('[AT] WebGL scene unavailable:', err.message);
        root.classList.add('no-webgl');
        this.ok = false;
        return Promise.resolve(false);
      }
    }

    buildParticles() {
      const gl = this.gl;
      const n = this.maxParticles;
      const seeds = new Float32Array(n * 3);
      const sizes = new Float32Array(n);
      const tints = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        seeds[i * 3] = Math.random();
        seeds[i * 3 + 1] = Math.random();
        seeds[i * 3 + 2] = Math.random();
        sizes[i] = 0.85 + Math.pow(Math.random(), 2.2) * 3.1;
        tints[i] = Math.random();
      }
      this.particleCount = n;
      this.particleVao = gl.createVertexArray();
      gl.bindVertexArray(this.particleVao);
      const mk = (data, loc, size) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      mk(seeds, 0, 3);
      mk(sizes, 1, 1);
      mk(tints, 2, 1);
      gl.bindVertexArray(null);
    }

    lineData(build) {
      const out = [];
      const seg = (a, b, alpha = 1) => {
        out.push(a[0], a[1], a[2], alpha, b[0], b[1], b[2], alpha);
      };
      build(seg);
      return new Float32Array(out);
    }

    makeLineBatch(data) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);
      return { vao, count: data.length / 4 };
    }

    buildLines() {
      const rot = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];

      // 同心环
      const rings = this.lineData((seg) => {
        const specs = [
          { r: 3.7, y: 2.55, tilt: 0.16, a: 0.9 },
          { r: 4.9, y: 1.25, tilt: -0.11, a: 0.55 },
          { r: 2.7, y: 3.55, tilt: 0.34, a: 0.7 }
        ];
        for (const s of specs) {
          const steps = 150;
          for (let i = 0; i < steps; i++) {
            const t0 = (i / steps) * TAU;
            const t1 = ((i + 1) / steps) * TAU;
            const p = (t) => {
              const x = Math.cos(t) * s.r;
              const z = Math.sin(t) * s.r;
              return [x, s.y + Math.sin(t) * s.r * s.tilt, z];
            };
            seg(p(t0), p(t1), s.a);
          }
        }
      });
      this.ringBatch = this.makeLineBatch(rings);

      // 八瓣莲花 + 中轴
      const lotus = this.lineData((seg) => {
        const petals = 8;
        const steps = 26;
        for (let p = 0; p < petals; p++) {
          const ang = (p / petals) * TAU;
          const side = (dir) => {
            let prev = null;
            for (let i = 0; i <= steps; i++) {
              const s = i / steps;
              const y = -0.8 + s * 7.0;
              const w = Math.pow(Math.sin(Math.PI * s), 0.85) * 1.35 * (1 - 0.34 * s);
              const x = w * dir;
              const z = 0;
              const rx = x * Math.cos(ang) - z * Math.sin(ang);
              const rz = x * Math.sin(ang) + z * Math.cos(ang);
              const pt = [rx, y, rz];
              if (prev) seg(prev, pt, 0.55);
              prev = pt;
            }
          };
          side(1);
          side(-1);
        }
      });
      this.lotusBatch = this.makeLineBatch(lotus);

      // 二十面体核心
      const ico = this.lineData((seg) => {
        const t = (1 + Math.sqrt(5)) / 2;
        const r = 1.28;
        const v = [
          [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
          [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
          [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
        ].map(([x, y, z]) => {
          const l = Math.hypot(x, y, z);
          return [(x / l) * r, (y / l) * r + 2.35, (z / l) * r];
        });
        const edge = r * 1.16;
        for (let i = 0; i < v.length; i++) {
          for (let j = i + 1; j < v.length; j++) {
            const d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]);
            if (d < edge) seg(v[i], v[j], 0.85);
          }
        }
      });
      this.icoBatch = this.makeLineBatch(ico);

      // 地面网格
      const grid = this.lineData((seg) => {
        const y = -5.4;
        for (let i = -9; i <= 9; i++) {
          const x = i * 2.2;
          seg([x, y, -19], [x, y, 19], 0.14);
          seg([-19, y, x], [19, y, x], 0.14);
        }
      });
      this.gridBatch = this.makeLineBatch(grid);
    }

    resize() {
      if (!this.gl) return;
      const rect = this.canvas.getBoundingClientRect();
      const cap = pageName === 'inner' ? 1.85 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, cap) * this.dprScale;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.dpr = dpr;
      this.aspect = w / h;
    }

    setProgress(v) { this.progressTarget = clamp(v); }
    setMood(name) { this.moodTarget = name === 'cool' ? 1 : 0; }
    setPointer(nx, ny) {
      this.pointerTargetX = clamp(nx, -1, 1);
      this.pointerTargetY = clamp(ny, -1, 1);
    }

    render(t) {
      if (!this.ok) return;
      const gl = this.gl;
      const w = this.canvas.width;
      const h = this.canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.016, 0.018, 0.026, this.lite ? 0 : 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const p = this.progress;
      const m = this.mood;
      const dist = (pageName === 'inner' ? lerp(18.5, 14.2, p) : lerp(26.5, 13.6, p)) * (1 - m * 0.08);
      const yaw = pageName === 'inner' ? 0.30 + p * 0.18 : lerp(-0.34, 0.56, p) + m * 0.24;
      const pitch = lerp(0.04, 0.20, p) + m * 0.05;
      const targetY = pageName === 'inner' ? 2.15 : lerp(3.3, 1.55, p);
      const targetX = pageName === 'inner' ? 0 : lerp(0, -2.7, p);
      const px = this.pointerX * 1.1;
      const py = -this.pointerY * 0.7;

      const eye = [
        Math.sin(yaw) * Math.cos(pitch) * dist + px,
        targetY + Math.sin(pitch) * dist + 1.0 + py,
        Math.cos(yaw) * Math.cos(pitch) * dist
      ];
      lookAt(this.view, eye, [targetX + px * 0.25, targetY, 0], [0, 1, 0]);
      perspective(this.proj, (pageName === 'inner' ? 38 : 42) * Math.PI / 180, this.aspect, 0.1, 140);
      multiply(this.vp, this.proj, this.view);

      let calls = 0;

      // 背景（lite 模式交给 CSS 渐变，省一次全屏着色）
      if (!this.lite) {
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(this.bg.p);
        gl.bindVertexArray(this.bgVao);
        gl.uniform2f(this.bg.u.uRes, w, h);
        gl.uniform1f(this.bg.u.uTime, t);
        gl.uniform1f(this.bg.u.uMood, m);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        calls++;
      }

      // 粒子
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(this.particles.p);
      gl.bindVertexArray(this.particleVao);
      gl.uniformMatrix4fv(this.particles.u.uVp, false, this.vp);
      gl.uniform1f(this.particles.u.uTime, t);
      gl.uniform1f(this.particles.u.uProgress, p);
      gl.uniform1f(this.particles.u.uPixel, this.dpr);
      const drawCount = this.lite ? Math.floor(this.particleCount * 0.55) : this.particleCount;
      gl.drawArrays(gl.POINTS, 0, drawCount);
      calls++;

      // 线条批次
      gl.useProgram(this.lines.p);
      gl.uniformMatrix4fv(this.lines.u.uVp, false, this.vp);
      gl.uniform1f(this.lines.u.uMood, m);
      const drawBatch = (batch, spin, color) => {
        gl.bindVertexArray(batch.vao);
        gl.uniform1f(this.lines.u.uSpin, spin);
        gl.uniform3fv(this.lines.u.uColor, color);
        gl.drawArrays(gl.LINES, 0, batch.count);
        calls++;
      };
      drawBatch(this.ringBatch, t * 0.055, [1.0, 0.42, 0.12]);
      drawBatch(this.lotusBatch, -t * 0.032, [0.95, 0.86, 0.70]);
      drawBatch(this.icoBatch, t * 0.22, [0.88, 0.65, 0.15]);
      drawBatch(this.gridBatch, 0, [0.12, 0.42, 0.50]);

      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      this.drawCalls = calls;
    }

    _onFrame(now) {
      if (!this.running) return;
      if (!this.last) this.last = now;
      const dtMs = Math.min(80, now - this.last);
      this.last = now;
      const dt = dtMs / 1000;
      this.time += dt;

      this.progress = damp(this.progress, this.progressTarget, 3.4, dt);
      this.mood = damp(this.mood, this.moodTarget, 2.0, dt);
      this.pointerX = damp(this.pointerX, this.pointerTargetX, 3.0, dt);
      this.pointerY = damp(this.pointerY, this.pointerTargetY, 3.0, dt);

      this.render(this.time);
      this.cpuFrameMs = +performance.now() - this.last;

      this.samples++;
      this.sampleSum += dtMs;
      if (this.samples >= 30) {
        this.frameMs = this.sampleSum / this.samples;
        this.fps = 1000 / Math.max(0.001, this.frameMs);
        this.samples = 0;
        this.sampleSum = 0;
        if (!fixedQuality && !reduced && this.time > 5.5 && this.time > this.adaptedAt + 3) {
          if (this.fps < 40 && this.dprScale > 0.72) {
            this.dprScale = 0.72;
            this.resize();
            this.adaptedAt = this.time;
          } else if (this.fps < 30 && !this.lite) {
            this.lite = true;
            this.adaptedAt = this.time;
          }
        }
      }
      this.raf = requestAnimationFrame(this._onFrame);
    }

    start() {
      if (!this.ok || this.running || reduced) return;
      this.running = true;
      this.last = 0;
      this.raf = requestAnimationFrame(this._onFrame);
    }

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    renderStatic() {
      if (!this.ok) return;
      this.resize();
      this.progress = this.progressTarget;
      this.mood = this.moodTarget;
      this.render(0.8);
    }
  }

  /* ---------- 加载器 ---------- */

  class Loader {
    constructor(sceneReady) {
      this.el = $('#loader');
      this.num = $('#load-num');
      this.bar = $('#load-bar');
      this.stageEl = $('#load-stage');
      this.glyphsEl = $('#load-glyphs');
      this.enterBtn = $('#load-enter');
      this.total = 4;
      this.gates = 0;
      this.shown = 0;
      this.target = 0;
      this.finished = false;
      this.entered = false;
      this.start = performance.now();
      this.glyphTimer = 0;
      this.autoTimer = 0;
      this.stages = [
        [0.00, '初始化渲染器'],
        [0.26, '编译场景着色器'],
        [0.52, '准备首帧'],
        [0.76, '校准排版'],
        [1.00, '点火完成 / READY']
      ];
      if (this.enterBtn) this.enterBtn.addEventListener('click', () => this.enter());
      this.run(sceneReady);
    }

    run(sceneReady) {
      if (reduced || !this.el) {
        this.revealNow();
        return;
      }
      this.paint();
      this.glyphTimer = window.setInterval(() => this.glyphs(), 95);
      const g = [
        Promise.resolve(),
        Promise.resolve(sceneReady),
        doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve(),
        new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
      ];
      g.forEach((p) => Promise.resolve(p).then(() => this.gate()).catch(() => this.gate()));
      window.setTimeout(() => this.finish(), 4200);
      const loop = () => {
        if (this.entered) return;
        this.shown = damp(this.shown, this.target, 7.5, 0.016);
        this.paint();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    gate() {
      this.gates = Math.min(this.total, this.gates + 1);
      this.target = this.gates / this.total;
      if (this.target >= 1) {
        const wait = Math.max(0, 880 - (performance.now() - this.start));
        window.setTimeout(() => this.finish(), wait + 180);
      }
    }

    paint() {
      if (!this.num) return;
      const pct = clamp(this.shown, 0, 1);
      this.num.textContent = String(Math.round(pct * 100)).padStart(3, '0');
      if (this.bar) this.bar.style.width = (pct * 100).toFixed(1) + '%';
      let label = this.stages[0][1];
      for (const [at, text] of this.stages) if (pct >= at) label = text;
      if (this.stageEl && this.stageEl.textContent !== label) this.stageEl.textContent = label;
    }

    glyphs() {
      if (!this.glyphsEl) return;
      const set = '火炎焱燚▚▞░▒▓/\\<>—';
      const len = 46;
      let out = '';
      for (let i = 0; i < len; i++) {
        out += Math.random() < this.shown ? '█' : set[Math.floor(Math.random() * set.length)];
      }
      this.glyphsEl.textContent = out;
    }

    finish() {
      if (this.finished) return;
      this.finished = true;
      this.target = 1;
      this.shown = 1;
      this.paint();
      if (this.glyphTimer) clearInterval(this.glyphTimer);
      if (!this.el) return;
      this.el.classList.add('ready');
      this.autoTimer = window.setTimeout(() => this.enter(), 1150);
    }

    enter() {
      if (this.entered) return;
      this.entered = true;
      if (this.autoTimer) clearTimeout(this.autoTimer);
      if (!this.el) { this.revealNow(); return; }
      this.el.classList.add('done');
      window.setTimeout(() => {
        this.el.classList.add('is-hidden');
        this.el.setAttribute('aria-hidden', 'true');
        this.revealNow();
      }, 860);
    }

    revealNow() {
      if (this.el) {
        this.el.classList.add('is-hidden');
        this.el.setAttribute('aria-hidden', 'true');
      }
      $$('.topbar, main, .foot, .rail').forEach((el) => el.removeAttribute('inert'));
      body.setAttribute('aria-busy', 'false');
      body.classList.add('is-ready');
      root.classList.add('at-ready');
      window.dispatchEvent(new CustomEvent('at:ready'));
    }
  }

  /* ---------- 光标 ---------- */

  class Cursor {
    constructor() {
      this.ring = $('#cursor-ring');
      this.dot = $('#cursor-dot');
      this.label = $('#cursor-label');
      this.x = window.innerWidth / 2;
      this.y = window.innerHeight / 2;
      this.rx = this.x;
      this.ry = this.y;
      this.dx = this.x;
      this.dy = this.y;
      this.active = false;
      this.enabled = fineMQ.matches && !reduced;
    }

    init() {
      if (!this.enabled || !this.ring || !this.dot) return;
      body.classList.add('cursor-on');
      document.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.x = e.clientX;
        this.y = e.clientY;
        this.hover(e.target);
      }, { passive: true });
      document.addEventListener('pointerdown', () => this.ring.classList.add('is-down'), { passive: true });
      document.addEventListener('pointerup', () => this.ring.classList.remove('is-down'), { passive: true });
      document.addEventListener('mouseleave', () => body.classList.remove('cursor-on'));
      document.addEventListener('mouseenter', () => body.classList.add('cursor-on'));
      this.loop();
    }

    hover(target) {
      const hit = target && target.closest ? target.closest('a, button, [data-cursor]') : null;
      if (hit) {
        const text = hit.getAttribute('data-cursor') ||
          (hit.tagName === 'BUTTON' ? '操作' : '打开');
        if (this.label) this.label.textContent = text;
        if (!this.active) {
          this.active = true;
          this.ring.classList.add('is-active');
        }
      } else if (this.active) {
        this.active = false;
        this.ring.classList.remove('is-active');
      }
    }

    loop() {
      const run = () => {
        this.rx = damp(this.rx, this.x, 14, 0.016);
        this.ry = damp(this.ry, this.y, 14, 0.016);
        this.dx = damp(this.dx, this.x, 30, 0.016);
        this.dy = damp(this.dy, this.y, 30, 0.016);
        this.ring.style.transform = `translate3d(${this.rx}px, ${this.ry}px, 0)`;
        this.dot.style.transform = `translate3d(${this.dx}px, ${this.dy}px, 0)`;
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }
  }

  /* ---------- 环境声（原创合成，默认关闭） ---------- */

  class Ambience {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.on = false;
      this.noise = null;
    }

    async build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC({ sampleRate: 48000 });
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      this.master = master;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      filter.Q.value = 0.7;
      filter.connect(master);

      [46, 69, 92.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 2 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        osc.detune.value = (i - 1) * 4;
        const g = ctx.createGain();
        g.gain.value = [0.42, 0.22, 0.07][i];
        osc.connect(g).connect(filter);
        osc.start();
      });

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain).connect(filter.frequency);
      lfo.start();

      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 0.5;
      const ng = ctx.createGain();
      ng.gain.value = 0.05;
      src.connect(bp).connect(ng).connect(master);
      src.start();
      this.noise = src;
      return true;
    }

    async toggle() {
      if (!this.ctx) {
        const ok = await this.build();
        if (!ok) return false;
      }
      if (this.ctx.state === 'suspended') {
        await Promise.race([
          this.ctx.resume(),
          new Promise((resolve) => setTimeout(resolve, 400))
        ]);
      }
      if (this.ctx.state !== 'running') return false;
      this.on = !this.on;
      const target = this.on ? 0.055 : 0;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setValueAtTime(this.master.gain.value, this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.8);
      return this.on;
    }

    suspend() {
      if (this.ctx && this.on) this.ctx.suspend();
    }

    resume() {
      if (this.ctx && this.on) this.ctx.resume();
    }
  }

  /* ---------- 滚动与进度 ---------- */

  function scrollProgress() {
    const max = root.scrollHeight - window.innerHeight;
    return max > 0 ? clamp(window.scrollY / max) : 0;
  }

  function setupScroll(scene) {
    const railFill = $('#rail-fill');
    const topbar = $('.topbar');
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = scrollProgress();
      scene.setProgress(p);
      if (railFill) railFill.style.height = (p * 100).toFixed(1) + '%';
      if (topbar) body.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    const sections = $$('[data-rail-index]');
    const links = $$('.rail a');
    if ('IntersectionObserver' in window && sections.length && links.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = entry.target.dataset.railIndex;
          links.forEach((a) => a.classList.toggle('is-current', a.dataset.rail === idx));
        });
      }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
      sections.forEach((s) => io.observe(s));
    }
  }

  function setupReveals() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    els.forEach((el) => {
      if (el.closest('.hero')) return;
      io.observe(el);
    });
  }

  function smoothScrollTo(hash) {
    const target = hash ? $(hash) : null;
    if (!target) return;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- 转场 ---------- */

  function setIncomingWipe() {
    try {
      if (sessionStorage.getItem('at:wipe') !== '1') return;
      sessionStorage.removeItem('at:wipe');
    } catch (e) { return; }
    body.classList.add('is-entering');
    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-entered')));
    window.setTimeout(() => body.classList.remove('is-entering', 'is-entered'), 1200);
  }

  function navigate(url) {
    if (!url) return;
    if (reduced) { location.href = url; return; }
    try { sessionStorage.setItem('at:wipe', '1'); } catch (e) {}
    body.classList.add('is-wiping');
    window.setTimeout(() => { location.href = url; }, 580);
  }

  function setupLinks() {
    $$('a[data-at-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const href = a.getAttribute('href');
        if (!href || href.startsWith('#')) return;
        e.preventDefault();
        navigate(href);
      });
    });
    $$('a[href^="#"]').forEach((a) => {
      if (a.hasAttribute('data-at-link')) return;
      a.addEventListener('click', (e) => {
        const hash = a.getAttribute('href');
        if (!hash || hash === '#') return;
        const target = $(hash);
        if (!target) return;
        e.preventDefault();
        smoothScrollTo(hash);
        history.replaceState(null, '', hash);
      });
    });
  }

  /* ---------- 菜单 / 声音 ---------- */

  function setupMenu() {
    const dialog = $('#menu');
    if (!dialog) return;
    const open = $('#menu-open');
    const close = $('#menu-close');
    open && open.addEventListener('click', () => {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      body.classList.add('is-locked');
    });
    const closeMenu = () => {
      if (dialog.close) dialog.close();
      else dialog.removeAttribute('open');
      body.classList.remove('is-locked');
    };
    close && close.addEventListener('click', closeMenu);
    dialog.addEventListener('close', () => body.classList.remove('is-locked'));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeMenu(); });
    $$('[data-menu-link]', dialog).forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const hash = a.getAttribute('href');
        closeMenu();
        window.setTimeout(() => smoothScrollTo(hash), 60);
      });
    });
  }

  function setupSound(audio) {
    const btn = $('#sound');
    if (!btn) return;
    const label = $('.snd-label', btn);
    btn.addEventListener('click', async () => {
      const on = await audio.toggle();
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (label) label.textContent = on ? '声音 开' : '声音 关';
    });
  }

  /* ---------- HUD 与测量 ---------- */

  const longTasks = [];
  try {
    if ('PerformanceObserver' in window) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) longTasks.push(Math.round(e.duration));
      }).observe({ type: 'longtask', buffered: true });
    }
  } catch (e) {}

  function setupHUD(scene) {
    if (params.get('hud') === '1') body.classList.add('hud');
    window.addEventListener('keydown', (e) => {
      if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        body.classList.toggle('hud');
      }
    });
    const hud = $('#hud');
    if (!hud) return;
    const paint = () => {
      if (!body.classList.contains('hud')) return;
      const res = scene && scene.ok ? `${scene.canvas.width}×${scene.canvas.height}` : 'fallback';
      hud.innerHTML = `
        <div class="hud-title"><span>AT / PERF</span><span class="${scene && scene.fps >= 50 ? 'ok' : 'warn'}">${scene && scene.ok ? Math.round(scene.fps) + ' FPS' : 'NO GL'}</span></div>
        <div class="row"><span>frame</span><b>${scene && scene.ok ? scene.frameMs.toFixed(1) + ' ms' : '—'}</b></div>
        <div class="row"><span>cpu</span><b>${scene && scene.ok ? scene.cpuFrameMs.toFixed(1) + ' ms' : '—'}</b></div>
        <div class="row"><span>init</span><b>${scene && scene.ok ? scene.initMs + ' ms' : '—'}</b></div>
        <div class="row"><span>dpr</span><b>${scene ? scene.dpr.toFixed(2) : '—'}</b></div>
        <div class="row"><span>canvas</span><b>${res}</b></div>
        <div class="row"><span>particles</span><b>${scene && scene.ok ? (scene.lite ? Math.floor(scene.particleCount * 0.55) : scene.particleCount) : 0}</b></div>
        <div class="row"><span>draws</span><b>${scene && scene.ok ? scene.drawCalls : 0}</b></div>
        <div class="row"><span>motion</span><b>${reduced ? 'reduce' : 'full'}</b></div>
        <div class="row"><span>quality</span><b>${fixedQuality ? 'fixed' : (scene && scene.lite ? 'lite' : 'adaptive')}</b></div>
        <div class="row"><span>longtask</span><b>${longTasks.length ? longTasks.length + ' / ' + Math.max(...longTasks) + ' ms' : '0'}</b></div>`;
    };
    paint();
    window.setInterval(paint, 600);
  }

  function measure(ms = 3000) {
    return new Promise((resolve) => {
      const sceneRef = window.AT.scene;
      if (!sceneRef || !sceneRef.ok || reduced) {
        resolve({
          mode: reduced ? 'reduced-motion' : 'static',
          fps: 0,
          frames: 0,
          duration: 0,
          frameMs: 0,
          worstFrame: 0,
          particles: sceneRef ? sceneRef.particleCount : 0,
          dpr: sceneRef ? sceneRef.dpr : 0,
          drawCalls: sceneRef ? sceneRef.drawCalls : 0
        });
        return;
      }
      let frames = 0;
      let sum = 0;
      let worst = 0;
      const start = performance.now();
      let last = start;
      const step = (t) => {
        const dt = t - last;
        last = t;
        frames++;
        sum += dt;
        worst = Math.max(worst, dt);
        if (t - start < ms) requestAnimationFrame(step);
        else {
          resolve({
            mode: 'animated',
            fps: +(frames * 1000 / (t - start)).toFixed(1),
            frames,
            duration: Math.round(t - start),
            frameMs: +(sum / frames).toFixed(2),
            worstFrame: +worst.toFixed(2),
            particles: sceneRef.lite ? Math.floor(sceneRef.particleCount * 0.55) : sceneRef.particleCount,
            dpr: +sceneRef.dpr.toFixed(2),
            drawCalls: sceneRef.drawCalls,
            longTasks: longTasks.slice()
          });
        }
      };
      requestAnimationFrame(step);
    });
  }

  function audit() {
    const entries = performance.getEntriesByType('resource') || [];
    const hosts = {};
    let transfer = 0;
    entries.forEach((e) => {
      try {
        const u = new URL(e.name);
        hosts[u.host] = (hosts[u.host] || 0) + 1;
      } catch (err) {}
      transfer += e.transferSize || 0;
    });
    return {
      resourceCount: entries.length,
      hosts,
      transferBytes: transfer,
      externalHosts: Object.keys(hosts).filter((h) => h !== location.host),
      localOnly: Object.keys(hosts).every((h) => h === location.host || h === ''),
      reduced,
      page: pageName
    };
  }

  function timing() {
    const nav = performance.getEntriesByType('navigation')[0];
    const paints = {};
    (performance.getEntriesByType('paint') || []).forEach((e) => { paints[e.name] = Math.round(e.startTime); });
    return {
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      load: nav ? Math.round(nav.loadEventEnd) : null,
      responseEnd: nav ? Math.round(nav.responseEnd) : null,
      paints,
      resources: (performance.getEntriesByType('resource') || []).map((e) => ({
        name: e.name.split('/').pop(),
        type: e.initiatorType,
        transfer: e.transferSize || 0,
        duration: Math.round(e.duration)
      }))
    };
  }

  function measureFrames(ms = 2000) {
    return new Promise((resolve) => {
      if (reduced) {
        resolve({ mode: 'reduced-motion', fps: 0, frames: 0, duration: 0, frameMs: 0, worstFrame: 0 });
        return;
      }
      let frames = 0;
      let sum = 0;
      let worst = 0;
      const start = performance.now();
      let last = start;
      const step = (t) => {
        const dt = t - last;
        last = t;
        frames++;
        sum += dt;
        worst = Math.max(worst, dt);
        if (t - start < ms) requestAnimationFrame(step);
        else resolve({
          mode: scene.ok ? 'animated' : 'dom-only',
          fps: +(frames * 1000 / (t - start)).toFixed(1),
          frames,
          duration: Math.round(t - start),
          frameMs: +(sum / frames).toFixed(2),
          worstFrame: +worst.toFixed(2)
        });
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- 启动 ---------- */

  const scene = new Scene($('#gl'));
  const audio = new Ambience();
  const cursor = new Cursor();

  // 暴露接口（内页 / 后续页面复用）
  window.AT = {
    version: '0.1.0',
    page: pageName,
    mood: moodName,
    scene,
    audio,
    navigate,
    setMood: (name) => scene.setMood(name),
    setProgress: (v) => scene.setProgress(v),
    registerPage: (name, def = {}) => {
      window.AT.pages[name] = def;
    },
    pages: {
      home: { mood: 'forge', transition: 'ember' },
      inner: { mood: 'cool', transition: 'ember' }
    },
    measure,
    measureFrames,
    timing,
    audit,
    get perf() {
      return {
        fps: +scene.fps.toFixed(1),
        frameMs: +scene.frameMs.toFixed(2),
        particles: scene.lite ? Math.floor(scene.particleCount * 0.55) : scene.particleCount,
        dpr: +scene.dpr.toFixed(2),
        drawCalls: scene.drawCalls,
        cpuFrameMs: +scene.cpuFrameMs.toFixed(2),
        initMs: scene.initMs,
        reduced,
        lite: scene.lite,
        renderer: scene.renderer || null
      };
    }
  };

  setIncomingWipe();
  $$('.topbar, main, .foot, .rail').forEach((el) => el.setAttribute('inert', ''));
  setupMenu();
  setupSound(audio);
  setupLinks();
  setupReveals();
  setupScroll(scene);
  setupHUD(scene);

  if (fineMQ.matches) {
    fineMQ.addEventListener && fineMQ.addEventListener('change', (e) => {
      if (e.matches && !reduced) cursor.init();
    });
  }

  const sceneReady = new Promise((resolve) => {
    // 先让加载器完成首帧，再编译着色器，避免首屏被 WebGL 初始化阻塞
    requestAnimationFrame(() => {
      setTimeout(() => {
        scene.init().then((ok) => {
          if (ok) {
            scene.setProgress(scrollProgress());
            if (reduced) scene.renderStatic();
            else scene.start();
          }
          resolve(ok);
        }).catch(() => resolve(false));
      }, 32);
    });
  });

  if (!reduced) {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    scene.resize();
    if (reduced) scene.renderStatic();
  }, { passive: true });

  const loader = new Loader(sceneReady);
  if (!reduced) cursor.init();

  document.addEventListener('visibilitychange', () => {
    if (doc.hidden) {
      scene.stop();
      audio.suspend();
    } else {
      audio.resume();
      if (!reduced && loader.entered) scene.start();
    }
  });

  reducedMQ.addEventListener && reducedMQ.addEventListener('change', (e) => {
    reduced = e.matches;
    root.classList.toggle('reduce-motion', reduced);
    if (reduced) {
      scene.stop();
      scene.renderStatic();
      body.classList.remove('cursor-on');
      loader.revealNow();
    } else {
      scene.start();
      if (fineMQ.matches) cursor.init();
    }
  });

  window.addEventListener('at:ready', () => {
    // 首屏后把滚动进度同步一次，避免刷新在中段时场景从 0 开始
    scene.setProgress(scrollProgress());
  }, { once: true });
})();
