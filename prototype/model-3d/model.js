/* BA-A 2.5D 分层爆炸 · CSS 3D + SVG · 无 WebGL */
(function () {
  "use strict";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var stage = document.getElementById("stage");
  var assembly = document.getElementById("assembly");
  var hotspots = document.getElementById("hotspots");
  var detailBody = document.getElementById("detail-body");
  var hotList = document.getElementById("hot-list");
  var flatView = document.getElementById("flat");
  var flatGrid = document.getElementById("flat-grid");
  var explodeIn = document.getElementById("explode");
  var explodeOut = document.getElementById("explode-out");
  var labelsIn = document.getElementById("labels");
  var autoIn = document.getElementById("auto");
  var flatIn = document.getElementById("flat-toggle");
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  var LAYERS = [
    { id: "carrier", name: "载体（内参）", mass: 45.0, status: "E", z: -80, color: "#5F6672", kind: "carrier" },
    { id: "frame", name: "承力框架", mass: 16.0, status: "E", z: -45, color: "#C8CDD4", kind: "frame" },
    { id: "energy", name: "能源 3 kWh", mass: 15.0, status: "V", z: -15, color: "#E0A526", kind: "energy" },
    { id: "thermal", name: "热管理", mass: 5.5, status: "E", z: 15, color: "#FF6A13", kind: "thermal" },
    { id: "compute", name: "算力 / 感知", mass: 4.5, status: "E", z: 45, color: "#37D3E8", kind: "compute" },
    { id: "protection", name: "防护 / 蒙皮", mass: 12.0, status: "E", z: 75, color: "#9AA0A8", kind: "protection" },
    { id: "payload", name: "任务载荷", mass: 6.0, status: "E", z: 105, color: "#B98CFF", kind: "payload" },
    { id: "qr", name: "5 点快拆", mass: 7.0, status: "V", z: 135, color: "#FF3A24", kind: "qr" }
  ];
  LAYERS.forEach(function (l, i) { l.index = i; l.visible = true; });
  var byId = {};
  LAYERS.forEach(function (l) { byId[l.id] = l; });

  var HOTSPOTS = [
    { id: "cone", no: "01", layer: "frame", x: 210, y: 176, title: "3 锥面承力", short: "3 锥面", value: "3", unit: "处", status: "V",
      note: "轴向 + 弯矩主承力，锥面同时定心；3 处锥面在背板上呈三角布置。", source: "BA-A 基线" },
    { id: "pin", no: "02", layer: "frame", x: 188, y: 300, title: "2 锥销定位", short: "2 锥销", value: "2", unit: "处", status: "V",
      note: "锥销只定位、不承力；目标重复定位 ±0.05 mm（E，待实测）。", source: "BA-A 基线；±0.05 mm 为 E" },
    { id: "anti", no: "03", layer: "frame", x: 210, y: 246, title: "1 防错", short: "防错", value: "1", unit: "处", status: "V",
      note: "限定唯一角向，防反装；与 2 锥销共同构成 3 + 2 + 1 接口。", source: "BA-A 基线" },
    { id: "qr", no: "04", layer: "qr", x: 210, y: 360, title: "5 点快拆", short: "5 点快拆", value: "5", unit: "点 / 7.0 kg", status: "V",
      note: "5 点锁紧，分钟级拆装；总成 7.0 kg 含法兰 / 销 / 锁 / 盲插。", source: "BA-A 基线" },
    { id: "energy", no: "05", layer: "energy", x: 236, y: 252, title: "能源 3 kWh", short: "3 kWh", value: "3.0", unit: "kWh / 15.0 kg", status: "V",
      note: "包级 200 Wh/kg；可用 2.7 kWh（90% DoD，E）。", source: "BA-A 基线" },
    { id: "thermal", no: "06", layer: "thermal", x: 176, y: 272, title: "热管理 2.0 m²", short: "2.0 m²", value: "2.0", unit: "m² / 440–1600 W", status: "V",
      note: "自然 440 W、行走 880 W、≥1.6 kW 液冷；壳体蒙皮即换热面。", source: "BA-A 基线" },
    { id: "compute", no: "07", layer: "compute", x: 210, y: 322, title: "算力 / 感知", short: "算力", value: "4.5", unit: "kg · Orin NX", status: "E",
      note: "Orin NX 100 TOPS / 10–25 W；感知 15–30 Hz，不直接控关节。", source: "control-01；质量 E" },
    { id: "payload", no: "08", layer: "payload", x: 110, y: 480, title: "任务载荷 / 工具", short: "载荷", value: "6.0", unit: "kg", status: "E",
      note: "单工具快换；双工具与专用末端作为 +4.0 kg 可选包。", source: "Q18-02 / BA-A 口径" },
    { id: "shell", no: "09", layer: "protection", x: 296, y: 210, title: "壳体 0 执行器", short: "0 执行器", value: "0", unit: "个", status: "V",
      note: "壳体不设独立执行器；关节运动全部由载体提供，壳体只做承力、防护与随动。", source: "BA-A 基线" },
    { id: "carrier", no: "10", layer: "carrier", x: 210, y: 430, title: "载体（内参）", short: "载体 45 kg", value: "45.0", unit: "kg", status: "E",
      note: "外购人形载体基准；公开规格 35–69 kg，140 kg 上限要求载体 ≤58 kg。", source: "Q18-02；待实测" }
  ];

  var state = {
    theta: -44, phi: -13, explode: 0.72, scale: 0.7,
    labels: false, auto: false, flat: false,
    selected: null, drag: null, anim: false, panX: 0
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------------------------------------------------------------- 图层 SVG */
  function wrap(inner) {
    return '<svg viewBox="0 0 420 780" xmlns="' + SVG_NS + '" aria-hidden="true">' + inner + "</svg>";
  }
  function path(d, stroke, fill, sw, dash) {
    return '<path d="' + d + '" fill="' + (fill || "none") + '" stroke="' + stroke + '" stroke-width="' + (sw || 1.2) +
      '" stroke-linecap="round" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function circle(cx, cy, r, stroke, fill, sw) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (fill || "none") + '" stroke="' + stroke +
      '" stroke-width="' + (sw || 1.2) + '"/>';
  }
  function layerSVG(kind) {
    var o = [];
    if (kind === "carrier") {
      o.push('<g fill="none" stroke="#5F6672" stroke-width="1" stroke-dasharray="4 5" opacity=".75">');
      o.push(circle(210, 74, 30, "#5F6672", "none", 1));
      o.push(path("M186 108 L234 108 L246 150 L240 330 L222 390 L198 390 L180 330 L174 150 Z", "#5F6672", "none", 1, "4 5"));
      o.push(path("M174 160 L180 300 L186 440 M246 160 L240 300 L234 440", "#5F6672", "none", 1, "4 5"));
      o.push(path("M178 396 L178 570 L178 716 M242 396 L242 570 L242 716", "#5F6672", "none", 1, "4 5"));
      o.push("</g>");
      [[174, 160], [246, 160], [174, 300], [246, 300], [178, 582], [242, 582], [178, 716], [242, 716]].forEach(function (p) {
        o.push(circle(p[0], p[1], 5, "#FF3A24", "#0B0D12", 1));
      });
    } else if (kind === "frame") {
      o.push(path("M136 144 L284 144 L300 180 L292 336 L270 382 L150 382 L128 336 L120 180 Z", "#C8CDD4", "rgba(200,205,212,.06)", 1.6));
      o.push(path("M162 168 L258 168 L270 196 L264 322 L250 356 L170 356 L156 322 L150 196 Z", "#3A424F", "none", 1));
      o.push(path("M150 168 L136 336 M270 168 L284 336", "#C8CDD4", "none", 1.1));
      o.push(path("M170 356 L210 372 L250 356", "#C8CDD4", "none", 1.1));
      // 3 锥面
      [[210, 176], [166, 350], [254, 350]].forEach(function (p) {
        o.push('<path d="M' + p[0] + " " + (p[1] - 13) + " L" + (p[0] + 11) + " " + (p[1] + 8) + " L" + (p[0] - 11) + " " + (p[1] + 8) +
          ' Z" fill="rgba(255,58,36,.18)" stroke="#FF3A24" stroke-width="1.8"/>');
        o.push(circle(p[0], p[1], 2.4, "#FF3A24", "#FF3A24", 0));
      });
      // 2 锥销
      [[188, 300], [232, 300]].forEach(function (p) {
        o.push(circle(p[0], p[1], 6.5, "#37D3E8", "none", 1.8));
        o.push(circle(p[0], p[1], 2, "#37D3E8", "#37D3E8", 0));
      });
      // 防错
      o.push(path("M210 234 L220 246 L210 258 L200 246 Z", "#E0A526", "none", 1.8));
    } else if (kind === "energy") {
      o.push('<rect x="168" y="184" width="84" height="148" rx="8" fill="rgba(224,165,38,.14)" stroke="#E0A526" stroke-width="1.5"/>');
      [214, 244, 274, 304].forEach(function (y) { o.push('<line x1="176" y1="' + y + '" x2="244" y2="' + y + '" stroke="#E0A526" stroke-width=".8" opacity=".55"/>'); });
      o.push('<rect x="180" y="192" width="60" height="14" rx="2" fill="none" stroke="#E0A526" stroke-width=".8" opacity=".7"/>');
      o.push('<text x="210" y="203" fill="#E0A526" font-size="9" font-family="monospace" text-anchor="middle">3 kWh</text>');
    } else if (kind === "thermal") {
      o.push('<rect x="148" y="190" width="124" height="164" rx="10" fill="rgba(255,106,19,.06)" stroke="#FF6A13" stroke-width="1.2" stroke-dasharray="5 4"/>');
      o.push(path("M158 204 H262 V216 H158 V228 H262 V240 H158 V252 H262 V264 H158 V276 H262 V288 H158 V300 H262 V312 H158 V324 H262",
        "#FF6A13", "none", .9));
    } else if (kind === "compute") {
      o.push('<rect x="188" y="306" width="44" height="34" rx="3" fill="rgba(55,211,232,.12)" stroke="#37D3E8" stroke-width="1.2"/>');
      [195, 201, 207, 213].forEach(function (x) { o.push(circle(x, 314, 1.4, "#37D3E8", "#37D3E8", 0)); });
      o.push('<text x="210" y="334" fill="#37D3E8" font-size="7" font-family="monospace" text-anchor="middle">EDGE</text>');
    } else if (kind === "protection") {
      var st = "#9AA0A8", fill = "rgba(154,160,168,.05)";
      o.push(path("M178 30 L242 30 L248 62 L244 92 L224 110 L210 116 L196 110 L176 92 L172 62 Z", st, fill, 1.4));
      o.push(path("M186 62 L234 62 L238 78 L228 94 L210 100 L192 94 L182 78 Z", "#242A34", "rgba(6,7,11,.75)", 1));
      o.push(path("M198 112 L222 112 L226 138 L194 138 Z", st, fill, 1.2));
      o.push(path("M136 142 L284 142 L294 176 L288 250 L276 334 L144 334 L132 250 L126 176 Z", st, fill, 1.4));
      o.push(path("M148 154 L272 154 L282 182 L276 250 L264 320 L156 320 L144 250 L138 182 Z", "#7C838E", "rgba(154,160,168,.06)", 1));
      o.push(path("M210 154 V320 M148 214 H272 M152 268 H268", "#4A515C", "none", .9));
      o.push(path("M210 160 V204 M196 214 H224", "#FF3A24", "none", 1.6, "0"));
      o.push(path("M148 320 L272 320 L264 356 L156 356 Z", st, fill, 1));
      o.push(path("M140 352 L280 352 L292 388 L272 406 L148 406 L128 388 Z", st, fill, 1.4));
      [["M122 146 L94 156 L84 196 L106 214 L132 200 L140 166 Z"], ["M104 206 L90 300 L108 316 L132 302 L136 212 Z"],
       ["M92 300 L118 316 L126 432 L104 442 L88 428 Z"], ["M96 438 L124 434 L130 472 L106 482 L94 468 Z"],
       ["M142 398 L200 398 L206 556 L188 578 L158 578 L138 554 Z"], ["M154 578 L192 578 L196 708 L184 730 L152 730 L142 704 Z"],
       ["M140 722 L194 722 L208 744 L210 758 L136 758 L130 742 Z"]].forEach(function (d) {
        o.push(path(d[0], st, fill, 1.2));
      });
      o.push(circle(116, 310, 15, "#FF3A24", "rgba(6,7,11,.75)", 1));
      o.push(circle(174, 582, 19, "#FF3A24", "rgba(6,7,11,.75)", 1));
      o.push('<g transform="translate(420,0) scale(-1,1)">');
      [["M122 146 L94 156 L84 196 L106 214 L132 200 L140 166 Z"], ["M104 206 L90 300 L108 316 L132 302 L136 212 Z"],
       ["M92 300 L118 316 L126 432 L104 442 L88 428 Z"], ["M96 438 L124 434 L130 472 L106 482 L94 468 Z"],
       ["M142 398 L200 398 L206 556 L188 578 L158 578 L138 554 Z"], ["M154 578 L192 578 L196 708 L184 730 L152 730 L142 704 Z"],
       ["M140 722 L194 722 L208 744 L210 758 L136 758 L130 742 Z"]].forEach(function (d) {
        o.push(path(d[0], st, fill, 1.2));
      });
      o.push(circle(116, 310, 15, "#FF3A24", "rgba(6,7,11,.75)", 1));
      o.push(circle(174, 582, 19, "#FF3A24", "rgba(6,7,11,.75)", 1));
      o.push("</g>");
    } else if (kind === "payload") {
      o.push('<rect x="88" y="470" width="34" height="22" rx="3" fill="rgba(185,140,255,.12)" stroke="#B98CFF" stroke-width="1.2"/>');
      o.push('<rect x="298" y="470" width="34" height="22" rx="3" fill="rgba(185,140,255,.12)" stroke="#B98CFF" stroke-width="1.2"/>');
      o.push(path("M110 492 V512 M310 492 V512", "#B98CFF", "none", 1.1));
      o.push('<rect x="150" y="430" width="26" height="16" rx="2" fill="rgba(185,140,255,.10)" stroke="#B98CFF" stroke-width="1"/>');
      o.push('<rect x="244" y="430" width="26" height="16" rx="2" fill="rgba(185,140,255,.10)" stroke="#B98CFF" stroke-width="1"/>');
    } else if (kind === "qr") {
      [[150, 160], [270, 160], [150, 372], [270, 372], [210, 338]].forEach(function (p) {
        o.push(circle(p[0], p[1], 9, "#FF3A24", "none", 1.8));
        o.push(circle(p[0], p[1], 3, "#FF3A24", "#FF3A24", 0));
        o.push(path("M" + (p[0] - 6) + " " + p[1] + " h12 M" + p[0] + " " + (p[1] - 6) + " v12", "#FF3A24", "none", 1));
      });
    }
    return wrap(o.join(""));
  }

  /* ---------------------------------------------------------------- 构建 */
  function buildLayers() {
    var rows = [];
    LAYERS.forEach(function (l) {
      var el = document.createElement("div");
      el.className = "layer" + (l.kind === "carrier" ? " ghost" : "");
      el.dataset.id = l.id;
      el.innerHTML = layerSVG(l.kind);
      assembly.appendChild(el);
      l.el = el;
      rows.push('<label class="layer-row" data-id="' + l.id + '">' +
        '<input type="checkbox" checked aria-label="显示 ' + esc(l.name) + '">' +
        '<span class="dot" style="background:' + l.color + '"></span>' +
        '<span class="name">' + esc(l.name) + '</span>' +
        '<span class="mass">' + l.mass.toFixed(1) + '</span>' +
        '<span class="st ' + (l.status === "E" ? "e" : "") + '">' + l.status + '</span>' +
        "</label>");
    });
    document.getElementById("layer-list").innerHTML = rows.join("");
    document.querySelectorAll(".layer-row").forEach(function (row) {
      var input = row.querySelector("input");
      input.addEventListener("change", function () {
        var l = byId[row.dataset.id];
        l.visible = input.checked;
        l.el.classList.toggle("off", !l.visible);
        row.classList.toggle("off", !l.visible);
        updateHotspots();
        updateFlat();
        if (state.selected && byId[state.selected].id === l.id) renderDetail();
      });
    });
  }

  function buildHotspots() {
    var list = [];
    HOTSPOTS.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hot";
      b.dataset.id = h.id;
      b.setAttribute("aria-label", h.no + " " + h.title + " " + h.value + " " + h.unit);
      b.innerHTML = h.no + '<span class="hot-label"><b>' + h.no + "</b>" + esc(h.short) + "</span>";
      b.addEventListener("click", function (ev) { ev.stopPropagation(); select(h.id); });
      hotspots.appendChild(b);
      h.el = b;
      list.push('<button type="button" class="hot-item" data-id="' + h.id + '">' +
        '<span class="no">' + h.no + '</span><span class="nm">' + esc(h.title) + '</span>' +
        '<span class="vv">' + h.value + " " + esc(h.unit) + "</span></button>");
    });
    hotList.innerHTML = list.join("");
    document.querySelectorAll(".hot-item").forEach(function (b) {
      b.addEventListener("click", function () { select(b.dataset.id); });
    });
  }

  function buildFlat() {
    flatGrid.innerHTML = LAYERS.map(function (l) {
      return '<div class="fv-card" data-id="' + l.id + '">' + layerSVG(l.kind) +
        '<div class="fv-name">' + esc(l.name) + '</div>' +
        '<div class="fv-meta"><span>' + l.mass.toFixed(1) + ' kg</span><span class="st ' + (l.status === "E" ? "e" : "") + '">' + l.status + "</span></div></div>";
    }).join("");
  }
  function updateFlat() {
    flatGrid.querySelectorAll(".fv-card").forEach(function (c) {
      c.style.opacity = byId[c.dataset.id].visible ? "1" : ".28";
    });
  }

  /* ---------------------------------------------------------------- 投影 */
  function layerZ(l) { return l.z + state.explode * l.index * 34; }
  function layerFan(l) { return state.explode * (l.index - 3.5) * 24; }
  function layerFy(l) { return state.explode * (l.index - 3.5) * 7; }

  function pointScreen(x, y, z, fan, fy) {
    var s = state.scale;
    var th = state.theta * Math.PI / 180;
    var ph = state.phi * Math.PI / 180;
    var X = (x - 210 + fan) * s;
    var Y = (y - 390 + fy) * s;
    var Z = z * s;
    var X1 = X * Math.cos(th) + Z * Math.sin(th);
    var Z1 = -X * Math.sin(th) + Z * Math.cos(th);
    var Y2 = Y * Math.cos(ph) - Z1 * Math.sin(ph);
    var Z2 = Y * Math.sin(ph) + Z1 * Math.cos(ph);
    var d = 1500;
    var p = d / (d - Z2);
    return { x: stage.clientWidth / 2 + X1 * p, y: stage.clientHeight / 2 + Y2 * p };
  }

  function computePan() {
    var sum = 0, n = 0;
    LAYERS.forEach(function (l) {
      var p = pointScreen(210, 390, layerZ(l), layerFan(l), layerFy(l));
      sum += p.x; n++;
    });
    return n ? stage.clientWidth / 2 - sum / n : 0;
  }

  function project(h) {
    var l = byId[h.layer];
    var p = pointScreen(h.x, h.y, layerZ(l) + 30, layerFan(l), layerFy(l));
    return { left: p.x + state.panX, top: p.y };
  }

  function updateHotspots() {
    if (state.flat) return;
    HOTSPOTS.forEach(function (h) {
      var l = byId[h.layer];
      if (!h.el) return;
      if (!l.visible) { h.el.classList.add("hide"); return; }
      h.el.classList.remove("hide");
      var p = project(h);
      h.el.style.left = p.left + "px";
      h.el.style.top = p.top + "px";
      h.el.classList.toggle("sel", state.selected === h.id);
    });
  }

  function apply() {
    var s = state.scale;
    state.panX = computePan();
    assembly.style.transform = "translateX(" + state.panX + "px) scale3d(" + s + "," + s + "," + s + ") rotateX(" + state.phi + "deg) rotateY(" + state.theta + "deg)";
    assembly.classList.toggle("anim", state.anim);
    LAYERS.forEach(function (l) {
      if (!l.el) return;
      l.el.style.setProperty("--z", layerZ(l));
      l.el.style.setProperty("--fan", layerFan(l));
      l.el.style.setProperty("--fy", layerFy(l));
    });
    explodeOut.textContent = Math.round(state.explode * 100);
    var ui = document.getElementById("explode-out-ui");
    if (ui) ui.textContent = Math.round(state.explode * 100);
    stage.classList.toggle("labels", state.labels);
    updateHotspots();
  }

  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight;
    var s = Math.min((w - 48) / 420, (h - 48) / 780);
    state.scale = clamp(s * 0.96, 0.32, 1.2);
    apply();
  }

  /* ---------------------------------------------------------------- 交互 */
  function setView(name, animate) {
    state.anim = !!animate;
    if (name === "front") { state.theta = 0; state.phi = 0; }
    if (name === "side") { state.theta = 58; state.phi = -8; }
    if (name === "iso") { state.theta = -44; state.phi = -13; }
    document.querySelectorAll("[data-view]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.view === name);
    });
    apply();
    if (animate) setTimeout(function () { state.anim = false; assembly.classList.remove("anim"); }, 520);
  }

  function select(id) {
    state.selected = id;
    renderDetail();
    updateHotspots();
  }

  function renderDetail() {
    var h = HOTSPOTS.filter(function (x) { return x.id === state.selected; })[0];
    if (!h) {
      detailBody.innerHTML = '<div class="dc-kicker">SELECT / 热点</div><h3>点击热点查看</h3>' +
        '<p class="dc-note">10 个热点覆盖承力、接口、能源、热、算力、载荷与壳体约束。点击模型上的编号，或下方列表。</p>' +
        '<div class="dc-src">图层可单独开关；爆炸滑杆改变层间距。</div>';
    } else {
      var l = byId[h.layer];
      detailBody.innerHTML = '<div class="dc-kicker">HOTSPOT / ' + h.no + '</div>' +
        '<h3>' + esc(h.title) + '</h3>' +
        '<div class="st ' + (h.status === "E" ? "e" : "") + '">' + (h.status === "V" ? "V 已核 / 基线" : "E 估算 / 待验证") + "</div>" +
        '<div class="dc-value">' + esc(h.value) + '<small>' + esc(h.unit) + "</small></div>" +
        '<p class="dc-note">' + esc(h.note) + "</p>" +
        '<div class="dc-src">图层：' + esc(l.name) + " · 来源：" + esc(h.source) + "</div>" +
        (l.visible ? "" : '<div class="warn">该图层当前已隐藏</div>');
    }
    document.querySelectorAll(".hot-item").forEach(function (b) {
      b.classList.toggle("sel", b.dataset.id === state.selected);
    });
  }

  function setFlat(on) {
    state.flat = on;
    stage.classList.toggle("flat", on);
    flatIn.checked = on;
    document.querySelectorAll(".turn").forEach(function (b) { b.disabled = on; });
    if (!on) {
      updateHotspots();
      if (state.auto && !reduceMQ.matches) tick();
    }
    updateFlat();
  }

  function reset() {
    state.theta = -44; state.phi = -13; state.explode = 0.72;
    state.selected = null;
    LAYERS.forEach(function (l) { l.visible = true; l.el.classList.remove("off"); });
    document.querySelectorAll(".layer-row").forEach(function (r) {
      r.classList.remove("off"); r.querySelector("input").checked = true;
    });
    if (state.flat) setFlat(false);
    setView("iso", true);
    renderDetail();
    updateFlat();
  }

  /* 旋转 */
  stage.addEventListener("pointerdown", function (ev) {
    if (state.flat || ev.target.closest(".hot") || ev.target.closest("button")) return;
    state.drag = { x: ev.clientX, y: ev.clientY };
    stage.classList.add("dragging");
    if (stage.setPointerCapture) stage.setPointerCapture(ev.pointerId);
  });
  stage.addEventListener("pointermove", function (ev) {
    if (!state.drag) return;
    var dx = ev.clientX - state.drag.x;
    var dy = ev.clientY - state.drag.y;
    state.drag = { x: ev.clientX, y: ev.clientY };
    state.theta = clamp(state.theta + dx * 0.38, -58, 58);
    state.phi = clamp(state.phi - dy * 0.26, -28, 28);
    state.anim = false;
    apply();
  });
  function endDrag() { state.drag = null; stage.classList.remove("dragging"); }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  /* 按钮 */
  document.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () { setView(b.dataset.view, true); });
  });
  document.querySelectorAll(".turn").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = b.dataset.turn;
      if (d === "left") state.theta = clamp(state.theta - 15, -58, 58);
      if (d === "right") state.theta = clamp(state.theta + 15, -58, 58);
      if (d === "up") state.phi = clamp(state.phi + 5, -28, 28);
      if (d === "down") state.phi = clamp(state.phi - 5, -28, 28);
      state.anim = true; apply();
      setTimeout(function () { state.anim = false; assembly.classList.remove("anim"); }, 260);
    });
  });
  document.getElementById("reset").addEventListener("click", reset);

  explodeIn.addEventListener("input", function () {
    state.explode = Number(explodeIn.value) / 100;
    apply();
  });
  labelsIn.addEventListener("change", function () {
    state.labels = labelsIn.checked;
    apply();
  });
  autoIn.addEventListener("change", function () {
    if (reduceMQ.matches) { autoIn.checked = false; return; }
    state.auto = autoIn.checked;
    if (state.auto) tick();
  });
  flatIn.addEventListener("change", function () { setFlat(flatIn.checked); });

  /* 键盘 */
  document.addEventListener("keydown", function (ev) {
    if (ev.target.matches("input,select,textarea")) return;
    var k = ev.key;
    if (k === "ArrowLeft") { state.theta = clamp(state.theta - 6, -58, 58); state.anim = false; apply(); ev.preventDefault(); }
    else if (k === "ArrowRight") { state.theta = clamp(state.theta + 6, -58, 58); state.anim = false; apply(); ev.preventDefault(); }
    else if (k === "ArrowUp") { state.phi = clamp(state.phi + 3, -28, 28); state.anim = false; apply(); ev.preventDefault(); }
    else if (k === "ArrowDown") { state.phi = clamp(state.phi - 3, -28, 28); state.anim = false; apply(); ev.preventDefault(); }
    else if (k === "+" || k === "=") { state.explode = clamp(state.explode + 0.06, 0, 1); explodeIn.value = state.explode * 100; apply(); }
    else if (k === "-" || k === "_") { state.explode = clamp(state.explode - 0.06, 0, 1); explodeIn.value = state.explode * 100; apply(); }
    else if (k === "l" || k === "L") { labelsIn.checked = !labelsIn.checked; state.labels = labelsIn.checked; apply(); }
    else if (k === "f" || k === "F") { setFlat(!state.flat); }
    else if (k === "r" || k === "R") { reset(); }
  });

  /* 自动旋转 */
  var raf = null;
  function tick() {
    if (!state.auto || state.flat || reduceMQ.matches) { raf = null; return; }
    state.theta += (state.dir || 1) * 0.16;
    if (state.theta > 58) { state.theta = 58; state.dir = -1; }
    if (state.theta < -58) { state.theta = -58; state.dir = 1; }
    state.anim = false;
    apply();
    raf = window.requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && raf) { window.cancelAnimationFrame(raf); raf = null; }
    else if (!document.hidden && state.auto && !raf) tick();
  });

  /* 初始化 */
  function init() {
    var params = new URLSearchParams(location.search);
    if (params.get("view") === "front" || params.get("view") === "side") setView(params.get("view"), false);
    if (params.get("explode")) {
      state.explode = clamp(Number(params.get("explode")), 0, 1);
      explodeIn.value = state.explode * 100;
    }
    if (params.get("labels") === "1") state.labels = true;
    if (params.get("labels") === "0") state.labels = false;

    buildLayers();
    buildHotspots();
    buildFlat();

    labelsIn.checked = state.labels;
    explodeIn.value = state.explode * 100;
    autoIn.disabled = reduceMQ.matches;
    if (reduceMQ.matches) {
      state.auto = false;
      document.getElementById("rm-chip").hidden = false;
    }
    document.getElementById("gl-note").textContent = (function () {
      try {
        var c = document.createElement("canvas");
        var gl = c.getContext("webgl") || c.getContext("experimental-webgl");
        return gl ? "WebGL 可用 · 本原型未使用" : "WebGL 不可用 · CSS 3D 正常";
      } catch (e) { return "WebGL 检测失败 · CSS 3D 正常"; }
    })();

    if (params.get("hide")) {
      params.get("hide").split(",").forEach(function (id) {
        var l = byId[id];
        if (!l) return;
        l.visible = false;
        l.el.classList.add("off");
        var row = document.querySelector('.layer-row[data-id="' + id + '"]');
        if (row) { row.classList.add("off"); row.querySelector("input").checked = false; }
      });
      updateFlat();
    }
    if (params.get("select")) select(params.get("select"));
    renderDetail();
    resize();
    if (params.get("flat") === "1") setFlat(true);
    if (params.get("view")) setView(params.get("view"), false);
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  }

  init();
})();
