/* 业火红莲 · 场景运行时（原创）
   一个全屏 WebGL2 场：黑场、余烬、莲花线框、档案环与地面网格。
   无第三方依赖、无外部纹理；所有几何与着色器为本原型手写。
   对外接口挂在 window.AT.scene 上，供各页面共用。 */
(() => {
  'use strict';

  const AT = (window.AT = window.AT || {});
  const doc = document;
  const root = doc.documentElement;
  const params = new URLSearchParams(location.search);
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = window.matchMedia('(pointer: fine)');
  const TAU = Math.PI * 2;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* 三个镜头：点火 / 索引 / 入章。相机位置、目标、视角与自转速度。 */
  const SHOTS = [
    {
      code: 'SHOT 01',
      name: '点火',
      en: 'IGNITION',
      eye: [0, 1.7, 11.2],
      target: [-2.5, 2.7, 0],
      fov: 44,
      spin: 0.055,
      note: '黑场到第一束光；莲花只露轮廓，余烬开始上升。'
    },
    {
      code: 'SHOT 02',
      name: '索引',
      en: 'INDEX',
      eye: [9.2, 4.4, 9.4],
      target: [0.4, 2.3, 0],
      fov: 37,
      spin: 0.12,
      note: '摄影机侧移，档案环与地面网格展开，索引成为画面主体。'
    },
    {
      code: 'SHOT 03',
      name: '入章',
      en: 'DIVE',
      eye: [0.5, 3.0, 6.4],
      target: [-1.3, 2.8, 0],
      fov: 52,
      spin: 0.22,
      note: '推入花心，线框出画；正文与台账接管画面。'
    }
  ];

  /* ---------------- 矩阵 ---------------- */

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
    for (let i = 0; i < 4; i++) {
      const ai0 = a[i], ai1 = a[i + 4], ai2 = a[i + 8], ai3 = a[i + 12];
      let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
      out[i] = b0 * ai0 + b1 * ai1 + b2 * ai2 + b3 * ai3;
      b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
      out[i + 4] = b0 * ai0 + b1 * ai1 + b2 * ai2 + b3 * ai3;
      b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
      out[i + 8] = b0 * ai0 + b1 * ai1 + b2 * ai2 + b3 * ai3;
      b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
      out[i + 12] = b0 * ai0 + b1 * ai1 + b2 * ai2 + b3 * ai3;
    }
    return out;
  }

  /* ---------------- 着色器 ---------------- */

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
uniform float uShot;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p);

  vec3 col = vec3(0.012, 0.013, 0.017);

  // 花心的红色余温，随镜头推进变亮
  float core = exp(-r * mix(3.1, 2.1, uShot));
  col += vec3(0.72, 0.055, 0.045) * core * (0.10 + 0.045 * sin(uTime * 0.42));

  // 冷银侧光，避免整体只剩红色
  float silver = smoothstep(1.05, 0.06, length(p - vec2(0.58, 0.42)));
  col += vec3(0.055, 0.065, 0.078) * silver * 0.85;

  // 下方暗部与横向扫描
  float low = smoothstep(0.1, -0.85, p.y);
  col += vec3(0.10, 0.012, 0.014) * low * 0.55;
  float scan = sin((uv.y + uTime * 0.012) * uRes.y * 0.55) * 0.5 + 0.5;
  col += vec3(0.014, 0.003, 0.004) * scan;

  // 胶片颗粒
  float g = hash(gl_FragCoord.xy + fract(uTime) * 173.0);
  col += (g - 0.5) * 0.020;

  // 极细扫描线 + 渐晕
  col *= 1.0 - 0.05 * step(0.5, fract(uv.y * uRes.y * 0.5));
  col *= smoothstep(1.22, 0.20, r);

  outColor = vec4(col, 1.0);
}`;

  const VERT_EMBERS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aSeed;
layout(location = 1) in float aSize;
layout(location = 2) in float aTint;
uniform mat4 uVp;
uniform float uTime;
uniform float uShot;
uniform float uPixel;
out float vTint;
out float vFade;

void main() {
  float t = uTime * (0.03 + aSeed.x * 0.05);
  float angle = aSeed.y * 6.28318 + t * 1.7 + aSeed.z * 3.0;
  float radius = 1.9 + aSeed.z * 7.8 + sin(t * 1.9 + aSeed.x * 9.0) * 0.55;
  radius *= 1.0 + uShot * 0.12;
  float y = mix(-4.6, 9.2, fract(aSeed.x + uTime * 0.004 + aSeed.z * 0.27));
  vec3 pos = vec3(cos(angle) * radius, y, sin(angle) * radius * 0.72);

  vec4 clip = uVp * vec4(pos, 1.0);
  gl_Position = clip;

  float depth = clamp(1.0 - (clip.w - 6.0) / 34.0, 0.16, 1.0);
  gl_PointSize = clamp(uPixel * aSize * (24.0 / max(1.0, clip.w)), 1.0, 6.0);
  vTint = aTint;
  vFade = depth;
}`;

  const FRAG_EMBERS = `#version 300 es
precision highp float;
in float vTint;
in float vFade;
out vec4 outColor;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(d));
  a = pow(a, 2.2);
  vec3 hot = vec3(1.0, 0.30, 0.22);
  vec3 silver = vec3(0.72, 0.76, 0.82);
  vec3 base = mix(hot, silver, vTint * vTint);
  outColor = vec4(base, a * vFade * 0.9);
}`;

  const VERT_LINES = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in float aAlpha;
layout(location = 2) in float aTint;
uniform mat4 uVp;
uniform float uSpin;
uniform float uShot;
out float vAlpha;
out float vTint;

void main() {
  vec3 p = aPos;
  float c = cos(uSpin);
  float s = sin(uSpin);
  p.xz = mat2(c, -s, s, c) * p.xz;
  p *= 1.0 + uShot * 0.04;
  vec4 clip = uVp * vec4(p, 1.0);
  gl_Position = clip;
  vAlpha = aAlpha * clamp(1.0 - (clip.w - 6.0) / 46.0, 0.08, 1.0);
  vTint = aTint;
}`;

  const FRAG_LINES = `#version 300 es
precision highp float;
in float vAlpha;
in float vTint;
out vec4 outColor;

void main() {
  vec3 silver = vec3(0.78, 0.82, 0.88);
  vec3 red = vec3(1.0, 0.20, 0.16);
  vec3 c = mix(silver, red, vTint);
  outColor = vec4(c, vAlpha * 0.85);
}`;

  /* ---------------- 场景 ---------------- */

  class Scene {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = null;
      this.ok = false;
      this.noGL = false;
      this.time = 0;
      this.shotIndex = 0;
      this.shotTarget = 0;
      this.shotBlend = 0;
      this.progress = 0;
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      this.cam = this.cloneShot(0);
      this.dpr = 1;
      this.dprCap = 2;
      this.fps = 0;
      this.frameMs = 16.7;
      this.drawCalls = 0;
      this.particles = 0;
      this.initMs = 0;
      this.lite = false;
      this.running = false;
      this.reduced = reducedMQ.matches || root.classList.contains('reduce-motion');
      this.maxParticles = window.innerWidth < 720 ? 1100 : (navigator.hardwareConcurrency <= 4 ? 1800 : 2600);
      this._frame = this._frame.bind(this);
      this._onResize = this._onResize.bind(this);
      this._samples = [];
    }

    cloneShot(i) {
      const s = SHOTS[i] || SHOTS[0];
      return { eye: s.eye.slice(), target: s.target.slice(), fov: s.fov, spin: s.spin };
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

    async boot() {
      if (params.has('no-gl')) {
        this.noGL = true;
        root.classList.add('no-webgl');
        return false;
      }
      const gl = this.canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance'
      });
      if (!gl) {
        this.noGL = true;
        root.classList.add('no-webgl');
        return false;
      }
      this.gl = gl;
      const start = performance.now();
      try {
        this.bg = this.program(VERT_BG, FRAG_BG);
        this.embers = this.program(VERT_EMBERS, FRAG_EMBERS);
        this.lines = this.program(VERT_LINES, FRAG_LINES);
        this.bgVao = gl.createVertexArray();
        this.buildEmbers();
        this.buildLines();
        if (params.has('lite')) {
          this.lite = true;
          this.dprCap = 0.75;
        }
        this.resize();
        this.render(0.4);
        this.ok = true;
        this.initMs = performance.now() - start;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        this.renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        this.bind();
        if (this.reduced) {
          this.draw();
        } else {
          this.running = true;
          this.last = performance.now();
          requestAnimationFrame(this._frame);
        }
        return true;
      } catch (err) {
        console.warn('[AT] 场景不可用：', err.message);
        this.noGL = true;
        root.classList.add('no-webgl');
        return false;
      }
    }

    bind() {
      window.addEventListener('resize', this._onResize, { passive: true });
      window.addEventListener('orientationchange', this._onResize, { passive: true });
      doc.addEventListener('visibilitychange', () => {
        if (doc.hidden) {
          this.running = false;
        } else if (this.ok && !this.reduced && !this.running) {
          this.running = true;
          this.last = performance.now();
          requestAnimationFrame(this._frame);
        }
      });
      if (fineMQ.matches) {
        window.addEventListener('pointermove', (e) => {
          this.pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
          this.pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });
      }
    }

    buildEmbers() {
      const gl = this.gl;
      const n = this.maxParticles;
      const seeds = new Float32Array(n * 3);
      const sizes = new Float32Array(n);
      const tints = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        seeds[i * 3] = Math.random();
        seeds[i * 3 + 1] = Math.random();
        seeds[i * 3 + 2] = Math.random();
        sizes[i] = 0.7 + Math.pow(Math.random(), 2.4) * 2.6;
        tints[i] = Math.random() * 0.85;
      }
      this.particles = n;
      this.emberVao = gl.createVertexArray();
      gl.bindVertexArray(this.emberVao);
      const attr = (data, loc, size) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      attr(seeds, 0, 3);
      attr(sizes, 1, 1);
      attr(tints, 2, 1);
      gl.bindVertexArray(null);
    }

    batch(builder) {
      const gl = this.gl;
      const data = [];
      const seg = (a, b, alpha = 1, tint = 0) => {
        data.push(a[0], a[1], a[2], alpha, tint, b[0], b[1], b[2], alpha, tint);
      };
      builder(seg);
      const arr = new Float32Array(data);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
      gl.bindVertexArray(null);
      return { vao, count: arr.length / 5 };
    }

    buildLines() {
      // 莲花：三层花瓣，每层 8 瓣，向外张开的曲线
      const lotus = this.batch((seg) => {
        const layers = [
          { petals: 8, scale: 1.78, y: 0.0, tilt: 0.34, twist: 0, alpha: 0.62, tint: 0.15 },
          { petals: 8, scale: 1.3, y: 0.46, tilt: 0.18, twist: Math.PI / 8, alpha: 0.72, tint: 0.55 },
          { petals: 8, scale: 0.82, y: 0.9, tilt: -0.06, twist: Math.PI / 16, alpha: 0.8, tint: 1 }
        ];
        for (const layer of layers) {
          for (let p = 0; p < layer.petals; p++) {
            const a = (p / layer.petals) * TAU + layer.twist;
            const pts = [];
            const steps = 9;
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const w = Math.sin(t * Math.PI) * 0.42 * (1 - 0.25 * t);
              const x = w * layer.scale;
              const y = (0.1 + t * 1.5) * layer.scale;
              const z = Math.sin(t * Math.PI) * 0.26 * layer.scale;
              pts.push([x, y, z]);
            }
            const placed = pts.map(([x, y, z]) => {
              const yy = y * Math.cos(layer.tilt);
              const zz = y * Math.sin(layer.tilt) + z;
              const rx = x * Math.cos(a) - zz * Math.sin(a);
              const rz = x * Math.sin(a) + zz * Math.cos(a);
              return [rx, yy + layer.y, rz];
            });
            const back = placed.slice().reverse();
            for (let i = 0; i < placed.length - 1; i++) {
              seg(placed[i], placed[i + 1], layer.alpha, layer.tint);
            }
            for (let i = 0; i < back.length - 1; i++) {
              seg(back[i], back[i + 1], layer.alpha * 0.72, layer.tint * 0.8);
            }
          }
        }
      });
      this.lotus = lotus;

      // 档案环：同心圆 + 刻度 + 十字准线
      const dial = this.batch((seg) => {
        const ring = (r, y, alpha, tint, dash = 0) => {
          const n = 108;
          for (let i = 0; i < n; i++) {
            if (dash && i % dash === 0) continue;
            const a0 = (i / n) * TAU;
            const a1 = ((i + 1) / n) * TAU;
            seg(
              [Math.cos(a0) * r, y, Math.sin(a0) * r],
              [Math.cos(a1) * r, y, Math.sin(a1) * r],
              alpha,
              tint
            );
          }
        };
        ring(4.6, 2.2, 0.22, 0.1, 3);
        ring(5.6, 2.2, 0.14, 0.05);
        ring(3.5, 2.2, 0.3, 0.4, 6);
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * TAU;
          const long = i % 4 === 0;
          const r0 = 4.6;
          const r1 = 4.6 + (long ? 0.42 : 0.18);
          seg(
            [Math.cos(a) * r0, 2.2, Math.sin(a) * r0],
            [Math.cos(a) * r1, 2.2, Math.sin(a) * r1],
            long ? 0.4 : 0.18,
            0.6
          );
        }
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + Math.PI / 4;
          const r = 6.4;
          const s = 0.55;
          const cx = Math.cos(a) * r;
          const cz = Math.sin(a) * r;
          const tx = -Math.sin(a) * 0.34;
          const tz = Math.cos(a) * 0.34;
          seg([cx - tx, 2.2 + s, cz - tz], [cx - tx, 2.2, cz - tz], 0.26, 0.4);
          seg([cx - tx, 2.2, cz - tz], [cx + tx, 2.2, cz + tz], 0.26, 0.4);
          seg([cx + tx, 2.2, cz + tz], [cx + tx, 2.2 + s, cz + tz], 0.26, 0.4);
        }
      });
      this.dial = dial;

      // 地面网格
      const grid = this.batch((seg) => {
        const y = -0.9;
        const span = 16;
        const step = 1.6;
        for (let i = -span; i <= span; i += step) {
          const fade = 1 - Math.abs(i) / (span + 1);
          seg([i, y, -span], [i, y, span], 0.10 * fade + 0.02, 0.1);
          seg([-span, y, i], [span, y, i], 0.10 * fade + 0.02, 0.1);
        }
      });
      this.grid = grid;

      // 远处测量线：竖向刻度，制造技术档案感
      const ticks = this.batch((seg) => {
        for (let i = 0; i < 2; i++) {
          const x = i === 0 ? -7.4 : 7.4;
          seg([x, -0.9, -3.5], [x, 7.6, -3.5], 0.14, 0.1);
          for (let t = 0; t < 18; t++) {
            const y = -0.9 + t * 0.47;
            const w = t % 5 === 0 ? 0.34 : 0.16;
            seg([x - w, y, -3.5], [x + w, y, -3.5], 0.2, 0.2);
          }
        }
      });
      this.ticks = ticks;
    }

    resize() {
      const gl = this.gl;
      if (!gl) return;
      const mobile = window.innerWidth < 720;
      const cap = this.lite ? 0.75 : mobile ? 1.6 : 2;
      this.dpr = Math.min(window.devicePixelRatio || 1, cap);
      const w = Math.floor(window.innerWidth * this.dpr);
      const h = Math.floor(window.innerHeight * this.dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }

    _onResize() {
      this.resize();
      if (this.reduced) this.draw();
    }

    setShot(index, instant = false) {
      const i = clamp(index | 0, 0, SHOTS.length - 1);
      this.shotTarget = i;
      root.dataset.shot = String(i);
      if (instant) {
        this.shotIndex = i;
        this.cam = this.cloneShot(i);
        if (this.reduced && this.ok) this.draw();
      }
      AT.emit && AT.emit('shot', { index: i, shot: SHOTS[i] });
    }

    playShot(index, duration = 1800) {
      if (this.reduced) {
        this.setShot(index, true);
        return Promise.resolve();
      }
      const from = { ...this.cam, eye: this.cam.eye.slice(), target: this.cam.target.slice() };
      const to = this.cloneShot(index);
      const start = performance.now();
      if (this._shotRaf) cancelAnimationFrame(this._shotRaf);
      return new Promise((resolve) => {
        this.shotTarget = index;
        const step = (now) => {
          const t = clamp((now - start) / duration);
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          this.cam.eye = from.eye.map((v, k) => lerp(v, to.eye[k], e));
          this.cam.target = from.target.map((v, k) => lerp(v, to.target[k], e));
          this.cam.fov = lerp(from.fov, to.fov, e);
          this.shotIndex = index;
          if (t < 1) {
            this._shotRaf = requestAnimationFrame(step);
          } else {
            this._shotRaf = 0;
            resolve();
          }
        };
        this._shotRaf = requestAnimationFrame(step);
      });
    }

    setProgress(p) {
      this.progress = clamp(p);
    }

    _frame(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
      this.last = now;
      this.time += dt;
      this.frameMs = lerp(this.frameMs, dt * 1000, 0.08);
      this._samples.push(dt * 1000);
      if (this._samples.length > 90) this._samples.shift();
      if (this._samples.length === 90) {
        const avg = this._samples.reduce((a, b) => a + b, 0) / this._samples.length;
        this.fps = 1000 / avg;
        this.adapt(avg);
      }
      this.draw();
      requestAnimationFrame(this._frame);
    }

    adapt(avg) {
      if (this.lite) {
        if (avg > 34 && this.dpr > 0.6) {
          this.dpr = Math.max(0.6, this.dpr - 0.1);
          this.resize();
        }
        this._samples = [];
        return;
      }
      if (avg > 40) {
        this.lite = true;
        this.dpr = Math.min(this.dpr, 0.75);
        this.resize();
      } else if (avg > 24) {
        this.dpr = Math.max(0.75, this.dpr - 0.15);
        this.resize();
      }
      this._samples = [];
    }

    draw() {
      const gl = this.gl;
      if (!gl || !this.ok) return;
      const w = this.canvas.width;
      const h = this.canvas.height;
      this.drawCalls = 0;

      const shot = SHOTS[this.shotTarget] || SHOTS[0];
      if (!this._shotRaf) {
        const ease = 1 - Math.exp(-2.2 * 0.016);
        this.cam.eye = this.cam.eye.map((v, i) => lerp(v, shot.eye[i], ease));
        this.cam.target = this.cam.target.map((v, i) => lerp(v, shot.target[i], ease));
        this.cam.fov = lerp(this.cam.fov, shot.fov, ease);
        this.cam.spin = lerp(this.cam.spin, shot.spin, ease);
        this.shotIndex = this.shotTarget;
      }

      this.pointer.x = lerp(this.pointer.x, this.pointer.tx, 0.045);
      this.pointer.y = lerp(this.pointer.y, this.pointer.ty, 0.045);

      const aspect = w / h;
      const narrow = aspect < 0.9;
      const proj = perspective(new Float32Array(16), (this.cam.fov * Math.PI) / 180, aspect, 0.1, 120);
      const view = lookAt(
        new Float32Array(16),
        [
          this.cam.eye[0] + this.pointer.x * 0.55 + (narrow ? 0.9 : 0),
          this.cam.eye[1] - this.pointer.y * 0.35,
          this.cam.eye[2] + (narrow ? 1.8 : 0)
        ],
        [this.cam.target[0] + (narrow ? 0.6 : 0), this.cam.target[1], this.cam.target[2]],
        [0, 1, 0]
      );
      const vp = multiply(new Float32Array(16), proj, view);

      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // 背景
      gl.useProgram(this.bg.p);
      gl.bindVertexArray(this.bgVao);
      gl.uniform2f(this.bg.u.uRes, w, h);
      gl.uniform1f(this.bg.u.uTime, this.time);
      gl.uniform1f(this.bg.u.uShot, this.shotIndex / 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.drawCalls++;

      // 线框批次
      gl.useProgram(this.lines.p);
      gl.uniformMatrix4fv(this.lines.u.uVp, false, vp);
      gl.uniform1f(this.lines.u.uShot, this.shotIndex / 2);
      const spin = this.time * this.cam.spin;
      const batches = [
        [this.lotus, spin],
        [this.dial, -spin * 0.55],
        [this.grid, spin * 0.2],
        [this.ticks, 0]
      ];
      for (const [batch, s] of batches) {
        gl.uniform1f(this.lines.u.uSpin, s);
        gl.bindVertexArray(batch.vao);
        gl.drawArrays(gl.LINES, 0, batch.count);
        this.drawCalls++;
      }

      // 余烬
      gl.useProgram(this.embers.p);
      gl.bindVertexArray(this.emberVao);
      gl.uniformMatrix4fv(this.embers.u.uVp, false, vp);
      gl.uniform1f(this.embers.u.uTime, this.time);
      gl.uniform1f(this.embers.u.uShot, this.shotIndex / 2);
      gl.uniform1f(this.embers.u.uPixel, this.dpr * (this.lite ? 0.8 : 1));
      const count = Math.floor(this.particles * (this.lite ? 0.55 : 1));
      gl.drawArrays(gl.POINTS, 0, count);
      this.drawCalls++;

      gl.bindVertexArray(null);
    }

    render(seconds = 0) {
      if (!this.ok) return;
      this.time = seconds;
      this.draw();
    }

    state() {
      return {
        ok: this.ok,
        noGL: this.noGL,
        reduced: this.reduced,
        fps: +this.fps.toFixed(1),
        frameMs: +this.frameMs.toFixed(1),
        dpr: +this.dpr.toFixed(2),
        particles: this.particles,
        drawCalls: this.drawCalls,
        shot: this.shotIndex,
        shotName: SHOTS[this.shotIndex] && SHOTS[this.shotIndex].en,
        lite: this.lite,
        renderer: this.renderer || null,
        initMs: +this.initMs.toFixed(1)
      };
    }
  }

  const canvas = doc.getElementById('gl');
  const scene = canvas ? new Scene(canvas) : null;

  AT.shots = SHOTS;
  AT.scene = scene;

  AT.audit = () => {
    const resources = performance.getEntriesByType('resource').map((r) => r.name);
    const local = location.origin;
    return {
      resources: resources.length,
      external: resources.filter((u) => !u.startsWith(local)),
      localOnly: resources.every((u) => u.startsWith(local))
    };
  };

  AT.measure = (ms = 2000) =>
    new Promise((resolve) => {
      if (!scene || !scene.ok) {
        resolve({ mode: 'dom-only', frames: 0 });
        return;
      }
      if (scene.reduced) {
        resolve({ mode: 'reduced-motion', frames: 0 });
        return;
      }
      let frames = 0;
      const start = performance.now();
      const tick = () => {
        frames++;
        const elapsed = performance.now() - start;
        if (elapsed < ms) requestAnimationFrame(tick);
        else resolve({
          mode: 'animated',
          frames,
          ms: Math.round(elapsed),
          measuredFps: +(frames / (elapsed / 1000)).toFixed(1),
          ...scene.state()
        });
      };
      requestAnimationFrame(tick);
    });

  // 事件总线（供页面脚本订阅）
  const listeners = new Map();
  AT.on = (name, fn) => {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
  };
  AT.emit = (name, payload) => {
    (listeners.get(name) || []).forEach((fn) => fn(payload));
  };

  // 自动启动
  AT.ready = (async () => {
    if (!scene) {
      root.classList.add('no-webgl');
      return false;
    }
    return scene.boot();
  })();
})();
