/* BA-A 图表组件 · 纯 SVG · 0 依赖 · 0 外链 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Source Han Sans SC","Microsoft YaHei",system-ui,sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Menlo,Consolas,"Noto Sans Mono CJK SC",monospace';

  function svg(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function text(x, y, s, o) {
    o = o || {};
    var t = svg("text", {
      x: x, y: y, fill: o.fill || "currentColor", "font-size": o.size || 11,
      "font-family": o.mono ? MONO : FONT, "text-anchor": o.anchor || "start",
      "font-weight": o.weight || 400
    });
    if (o.opacity) t.setAttribute("opacity", o.opacity);
    t.textContent = s;
    return t;
  }
  function line(x1, y1, x2, y2, stroke, w, dash, op) {
    var l = svg("line", {
      x1: x1, y1: y1, x2: x2, y2: y2, stroke: stroke,
      "stroke-width": w || 1
    });
    if (dash) l.setAttribute("stroke-dasharray", dash);
    if (op) l.setAttribute("opacity", op);
    return l;
  }
  function rect(x, y, w, h, o) {
    o = o || {};
    var r = svg("rect", {
      x: x, y: y, width: Math.max(0, w), height: Math.max(0, h),
      rx: o.rx || 0, fill: o.fill || "none", stroke: o.stroke || "none",
      "stroke-width": o.sw || 0
    });
    if (o.opacity) r.setAttribute("opacity", o.opacity);
    return r;
  }
  function fmt(v) {
    if (typeof v !== "number") return String(v);
    if (Math.abs(v) < 1 && v !== 0) return (Math.round(v * 100) / 100).toString();
    var n = Math.round(v * 10) / 10;
    return (n % 1 === 0 ? n.toFixed(0) : n.toString());
  }
  function css(el, name) {
    return getComputedStyle(el).getPropertyValue("--" + name).trim();
  }
  function palette(el) {
    return {
      ink: css(el, "ink"), ink2: css(el, "ink2"), ink3: css(el, "ink3"),
      bg: css(el, "bg"), bg2: css(el, "bg2"), line: css(el, "line"), line2: css(el, "line2"),
      red: css(el, "red"), gold: css(el, "gold"), flame: css(el, "flame"),
      cyan: css(el, "cyan"), ok: css(el, "ok"), violet: css(el, "violet"),
      silver: css(el, "silver"), muted: css(el, "muted"), steel: css(el, "steel")
    };
  }
  function colorOf(P, name) {
    var map = {
      steel: P.steel, silver: P.silver, slate: P.muted, gold: P.gold, flame: P.flame,
      cyan: P.cyan, violet: P.violet, ember: P.red, muted: P.muted
    };
    return map[name] || name || P.silver;
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p;
    var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function statusMark(P, x, y, status) {
    if (status === "V") {
      var c = svg("circle", { cx: x, cy: y, r: 2.6, fill: P.cyan });
      return c;
    }
    var d = svg("path", {
      d: "M" + x + " " + (y - 3.6) + " L" + (x + 3.6) + " " + y + " L" + x + " " + (y + 3.6) + " L" + (x - 3.6) + " " + y + " Z",
      fill: "none", stroke: P.gold, "stroke-width": 1
    });
    return d;
  }
  function makeSvg(el, w, h, label) {
    var s = svg("svg", {
      width: w, height: h, viewBox: "0 0 " + w + " " + h,
      role: "img", "aria-label": label
    });
    s.style.display = "block";
    s.style.width = "100%";
    s.style.height = "auto";
    return s;
  }

  /* ---------------------------------------------------------------- 横向柱状 */
  function renderBar(el, spec) {
    var P = palette(el);
    var w = Math.max(260, el.clientWidth || 620);
    var compact = w < 520;
    var items = spec.items;
    var rowH = compact ? 26 : 30;
    var m = { t: 14, r: compact ? 58 : 82, b: 28, l: spec.labelWidth || (compact ? 78 : 112) };
    var h = spec.height || items.length * rowH + m.t + m.b;
    var max = spec.max || niceMax(Math.max.apply(null, items.map(function (d) { return d.value; })));
    var x = function (v) { return m.l + v / max * (w - m.l - m.r); };
    var s = makeSvg(el, w, h, spec.title || "柱状图");
    // 网格
    for (var i = 0; i <= 4; i++) {
      var v = max * i / 4;
      s.appendChild(line(x(v), m.t, x(v), h - m.b, P.line, 1, null, .55));
      s.appendChild(text(x(v), h - m.b + 14, fmt(v), { size: 8, fill: P.ink3, anchor: "middle", mono: true }));
    }
    s.appendChild(text(w - m.r + 34, h - 9, spec.unit || "", { size: 8, fill: P.ink3, mono: true }));
    items.forEach(function (d, idx) {
      var y = m.t + idx * rowH + rowH / 2;
      s.appendChild(text(m.l - 10, y + 3.5, d.label, { size: compact ? 9 : 10, fill: P.ink2, anchor: "end" }));
      var bw = Math.max(2, x(d.value) - m.l);
      var r = rect(m.l, y - (compact ? 7 : 8), bw, compact ? 14 : 16, { rx: 2, fill: colorOf(P, d.color), opacity: .9 });
      var ttl = svg("title");
      ttl.textContent = d.label + "：" + fmt(d.value) + " " + (spec.unit || "");
      r.appendChild(ttl);
      s.appendChild(r);
      s.appendChild(text(m.l + bw + 7, y + 3.5, fmt(d.value), { size: 9, fill: P.ink, mono: true, weight: 700 }));
      if (d.status) s.appendChild(statusMark(P, m.l + bw + 34, y, d.status));
    });
    // 总计线
    if (spec.total) {
      var tx = x(spec.total);
      if (tx < w - m.r) {
        s.appendChild(line(tx, m.t - 4, tx, h - m.b, P.red, 1.2, "5 4", .8));
        s.appendChild(text(tx - 4, m.t + 6, "总 " + fmt(spec.total) + " " + (spec.unit || ""),
          { size: 8, fill: P.red, anchor: "end", mono: true }));
      }
    }
    el.appendChild(s);
  }

  /* ---------------------------------------------------------------- 曲线 */
  function renderLine(el, spec) {
    var P = palette(el);
    var w = Math.max(260, el.clientWidth || 620);
    var h = spec.height || (w < 520 ? 270 : 310);
    var m = { t: 18, r: 18, b: 38, l: 44 };
    var pts = spec.points;
    var xmax = spec.xMax || niceMax(Math.max.apply(null, pts.map(function (d) { return d.x; })));
    var ymax = spec.yMax || niceMax(Math.max.apply(null, pts.map(function (d) { return d.y; })));
    var x = function (v) { return m.l + v / xmax * (w - m.l - m.r); };
    var y = function (v) { return h - m.b - v / ymax * (h - m.t - m.b); };
    var s = makeSvg(el, w, h, spec.title || "曲线图");
    // 网格
    for (var i = 0; i <= 4; i++) {
      var gy = y(ymax * i / 4);
      s.appendChild(line(m.l, gy, w - m.r, gy, P.line, 1, null, .55));
      s.appendChild(text(m.l - 8, gy + 3, fmt(ymax * i / 4), { size: 8, fill: P.ink3, anchor: "end", mono: true }));
    }
    for (var j = 0; j <= 4; j++) {
      var gx = x(xmax * j / 4);
      s.appendChild(text(gx, h - m.b + 14, fmt(xmax * j / 4), { size: 8, fill: P.ink3, anchor: "middle", mono: true }));
    }
    s.appendChild(text(w - m.r, h - 6, spec.xLabel || "", { size: 9, fill: P.ink3, anchor: "end" }));
    s.appendChild(text(m.l - 8, m.t + 4, spec.yLabel || "", { size: 9, fill: P.ink3, anchor: "end" }));
    // 区域 + 线
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + x(p.x) + " " + y(p.y); }).join(" ");
    s.appendChild(svg("path", {
      d: d + " L" + x(pts[pts.length - 1].x) + " " + y(0) + " L" + x(pts[0].x) + " " + y(0) + " Z",
      fill: P.cyan, opacity: .07
    }));
    s.appendChild(svg("path", { d: d, fill: "none", stroke: P.cyan, "stroke-width": 2.2 }));
    pts.forEach(function (p, i) {
      var c = svg("circle", { cx: x(p.x), cy: y(p.y), r: 4.2, fill: P.bg, stroke: P.cyan, "stroke-width": 1.8 });
      var ttl = svg("title");
      ttl.textContent = p.label + "：" + fmt(p.x) + " " + (spec.xUnit || "kW") + " / " + fmt(p.y) + " h";
      c.appendChild(ttl);
      s.appendChild(c);
      var right = x(p.x) < w * .72;
      var nearTop = y(p.y) < m.t + 34;
      var lx = x(p.x) + (right ? 9 : -9);
      var ly = nearTop ? y(p.y) + 14 : y(p.y) - 9;
      s.appendChild(text(lx, ly, p.label,
        { size: 9, fill: P.ink2, anchor: right ? "start" : "end" }));
      s.appendChild(text(lx, ly + 12, fmt(p.x) + " kW · " + (p.hLabel || (fmt(p.y) + " h")),
        { size: 8, fill: P.ink3, anchor: right ? "start" : "end", mono: true }));
    });
    // 基准注记
    if (spec.note) s.appendChild(text(m.l, h - 4, spec.note, { size: 8, fill: P.ink3 }));
    el.appendChild(s);
  }

  /* ---------------------------------------------------------------- 区间条 */
  function renderRange(el, spec) {
    var P = palette(el);
    var w = Math.max(260, el.clientWidth || 620);
    var compact = w < 520;
    var items = spec.items;
    var rowH = compact ? 28 : 32;
    var m = { t: 16, r: compact ? 64 : 84, b: 28, l: spec.labelWidth || (compact ? 92 : 126) };
    var h = spec.height || items.length * rowH + m.t + m.b;
    var max = spec.max || niceMax(Math.max.apply(null, items.map(function (d) { return d.max; })));
    var x = function (v) { return m.l + v / max * (w - m.l - m.r); };
    var s = makeSvg(el, w, h, spec.title || "区间图");
    for (var i = 0; i <= 4; i++) {
      var v = max * i / 4;
      s.appendChild(line(x(v), m.t, x(v), h - m.b, P.line, 1, null, .55));
      s.appendChild(text(x(v), h - m.b + 14, fmt(v), { size: 8, fill: P.ink3, anchor: "middle", mono: true }));
    }
    s.appendChild(text(w - m.r + 38, h - 9, spec.unit || "", { size: 8, fill: P.ink3, mono: true }));
    items.forEach(function (d, idx) {
      var y = m.t + idx * rowH + rowH / 2;
      s.appendChild(text(m.l - 10, y + 3.5, d.label, { size: compact ? 9 : 10, fill: P.ink2, anchor: "end" }));
      s.appendChild(line(x(d.min), y, x(d.max), y, P.cyan, 2.4));
      s.appendChild(line(x(d.min), y - 4, x(d.min), y + 4, P.cyan, 1.6));
      s.appendChild(line(x(d.max), y - 4, x(d.max), y + 4, P.cyan, 1.6));
      s.appendChild(svg("circle", { cx: x(d.min), cy: y, r: 2.4, fill: P.cyan }));
      s.appendChild(svg("circle", { cx: x(d.max), cy: y, r: 2.4, fill: P.cyan }));
      s.appendChild(text(x(d.max) + 7, y + 3.5, fmt(d.min) + "–" + fmt(d.max) + " " + (spec.unit || ""),
        { size: 8, fill: P.ink, mono: true }));
    });
    el.appendChild(s);
  }

  /* ---------------------------------------------------------------- 桑基 */
  function renderSankey(el, spec) {
    var P = palette(el);
    var w = Math.max(280, el.clientWidth || 760);
    var compact = w < 560;
    var h = spec.height || (compact ? 380 : 460);
    var m = { t: 54, r: compact ? 78 : 112, b: 30, l: compact ? 78 : 112 };
    var nodes = spec.nodes, links = spec.links;
    var cols = [];
    nodes.forEach(function (n) { (cols[n.col] || (cols[n.col] = [])).push(n); });
    var colCount = cols.length;
    var colW = (w - m.l - m.r) / Math.max(1, colCount - 1);
    var nodeW = compact ? 10 : 12;
    var nodeMap = {};
    nodes.forEach(function (n) {
      n.in = 0; n.out = 0;
      links.forEach(function (l) {
        if (l.target === n.id) n.in += l.value;
        if (l.source === n.id) n.out += l.value;
      });
      n.total = Math.max(n.in, n.out);
      n.x = m.l + n.col * colW;
      n.y0 = 0; n.y1 = 0;
      nodeMap[n.id] = n;
    });
    var avail = h - m.t - m.b;
    cols.forEach(function (list) {
      var gap = compact ? 18 : 26;
      var sum = list.reduce(function (a, n) { return a + n.total; }, 0);
      var usable = avail - gap * (list.length - 1);
      var scale = usable / Math.max(1, sum);
      var totalH = sum * scale + gap * (list.length - 1);
      var y = m.t + (avail - totalH) / 2;
      list.forEach(function (n) {
        n.h = Math.max(10, n.total * scale);
        n.y0 = y; n.y1 = y + n.h;
        y += n.h + gap;
      });
    });
    cols.forEach(function (list) {
      var inOff = {}, outOff = {};
      list.forEach(function (n) { inOff[n.id] = n.y0; outOff[n.id] = n.y0; });
      links.forEach(function (l) {
        if (inOff[l.target] !== undefined && nodeMap[l.target].col === list[0].col) {
          l.ty0 = inOff[l.target];
          l.ty1 = l.ty0 + l.value * (nodeMap[l.target].h / nodeMap[l.target].total);
          inOff[l.target] = l.ty1;
        }
        if (outOff[l.source] !== undefined && nodeMap[l.source].col === list[0].col) {
          l.sy0 = outOff[l.source];
          l.sy1 = l.sy0 + l.value * (nodeMap[l.source].h / nodeMap[l.source].total);
          outOff[l.source] = l.sy1;
        }
      });
    });
    var s = makeSvg(el, w, h, spec.title || "桑基图");
    // 列标题
    var heads = ["源 / SOURCE", "母线 / BUS", "分支 / BRANCH", "输出 / OUTPUT"];
    cols.forEach(function (list, i) {
      var hx = m.l + i * colW + (i === 0 ? 0 : nodeW / 2);
      s.appendChild(text(hx, 24, heads[i] || "", {
        size: 8, fill: P.ink3, mono: true, anchor: i === 0 ? "start" : "middle"
      }));
    });
    // ribbons
    links.forEach(function (l) {
      var a = nodeMap[l.source], b = nodeMap[l.target];
      var x1 = a.x + nodeW, x2 = b.x;
      var dx = Math.max(30, (x2 - x1) * .45);
      var d = "M" + x1 + " " + l.sy0 + " C" + (x1 + dx) + " " + l.sy0 + ", " + (x2 - dx) + " " + l.ty0 + ", " + x2 + " " + l.ty0 +
        " L" + x2 + " " + l.ty1 + " C" + (x2 - dx) + " " + l.ty1 + ", " + (x1 + dx) + " " + l.sy1 + ", " + x1 + " " + l.sy1 + " Z";
      var col = a.id === "battery" ? "gold" : a.id === "bus" ? "cyan" : a.id === "drive" ? "silver" : a.id === "compute" ? "cyan" : "flame";
      var path = svg("path", { d: d, fill: colorOf(P, col), stroke: colorOf(P, col), "stroke-width": .6, opacity: .28 });
      var ttl = svg("title");
      ttl.textContent = a.label + " → " + b.label + "：" + l.value + " W";
      path.appendChild(ttl);
      s.appendChild(path);
      if (l.value >= 500) {
        var mx = (x1 + x2) / 2, my = (l.sy0 + l.sy1 + l.ty0 + l.ty1) / 4;
        s.appendChild(rect(mx - 24, my - 9, 48, 17, { rx: 2, fill: P.bg, opacity: .86 }));
        s.appendChild(text(mx, my + 3, l.value + " W", { size: 9, fill: P.ink, anchor: "middle", mono: true, weight: 700 }));
      }
    });
    // nodes + labels
    nodes.forEach(function (n) {
      var col = n.col === 0 ? "gold" : n.col === 1 ? "cyan" : n.id === "heat" ? "ember" : n.id === "mech" ? "silver" : n.id === "thermal" ? "flame" : "cyan";
      s.appendChild(rect(n.x, n.y0, nodeW, n.h, { rx: 2, fill: colorOf(P, col), stroke: P.bg, "stroke-width": 1 }));
      var small = n.h < 44;
      if (n.col === 0) {
        s.appendChild(text(n.x - 8, n.y0 + Math.min(16, n.h / 2), n.label,
          { size: compact ? 8 : 9, fill: P.ink2, anchor: "end" }));
        s.appendChild(text(n.x - 8, n.y0 + Math.min(30, n.h / 2 + 13), n.total + " W",
          { size: compact ? 8 : 9, fill: P.ink, anchor: "end", mono: true, weight: 700 }));
      } else if (n.col === colCount - 1) {
        s.appendChild(text(n.x + nodeW + 8, n.y0 + 12, n.label, { size: compact ? 8 : 9, fill: P.ink2 }));
        s.appendChild(text(n.x + nodeW + 8, n.y0 + 25, n.total + " W", { size: compact ? 8 : 9, fill: P.ink, mono: true, weight: 700 }));
      } else {
        var lx = n.x + nodeW + 7;
        var ly = n.y0 - 6;
        s.appendChild(line(n.x + nodeW / 2, n.y0 - 2, n.x + nodeW / 2, n.y0 - 10, P.line2, 1));
        if (small) {
          s.appendChild(rect(lx - 3, n.y0 + n.h / 2 - 7, 96, 14, { rx: 2, fill: P.bg, opacity: .88 }));
          s.appendChild(text(lx, n.y0 + n.h / 2 + 3, n.label + " " + n.total + " W",
            { size: 8, fill: P.ink2, mono: true }));
        } else {
          s.appendChild(text(lx, ly, n.label, { size: 9, fill: P.ink2 }));
          s.appendChild(text(lx, ly + 12, n.total + " W", { size: 9, fill: P.ink, mono: true, weight: 700 }));
        }
      }
    });
    el.appendChild(s);
  }

  /* ---------------------------------------------------------------- 表格 */
  function renderTable(el, spec) {
    var wrap = document.createElement("div");
    wrap.className = "yh-table-wrap";
    var t = document.createElement("table");
    t.className = "yh-table";
    if (spec.caption) {
      var cap = document.createElement("caption");
      cap.textContent = spec.caption;
      t.appendChild(cap);
    }
    var thead = document.createElement("thead");
    var tr = document.createElement("tr");
    spec.columns.forEach(function (c) {
      var th = document.createElement("th");
      th.textContent = c.label;
      if (c.align === "right") th.style.textAlign = "right";
      tr.appendChild(th);
    });
    thead.appendChild(tr); t.appendChild(thead);
    var tb = document.createElement("tbody");
    spec.rows.forEach(function (row) {
      var r = document.createElement("tr");
      spec.columns.forEach(function (c) {
        var td = document.createElement("td");
        var v = row[c.key];
        if (c.num) { td.className = "num"; td.textContent = v; }
        else if (c.status) {
          td.innerHTML = '<span class="yh-st ' + (v === "V" ? "v" : "e") + '">' + (v === "V" ? "V 已核" : "E 估算") + "</span>";
        } else if (c.id) { td.className = "id"; td.textContent = v; }
        else { td.textContent = v; }
        if (c.align === "right") td.style.textAlign = "right";
        r.appendChild(td);
      });
      tb.appendChild(r);
    });
    t.appendChild(tb);
    if (spec.foot) {
      var tf = document.createElement("tfoot");
      var fr = document.createElement("tr");
      spec.columns.forEach(function (c, i) {
        var td = document.createElement("td");
        td.textContent = spec.foot[c.key] || "";
        if (c.num) { td.className = "num"; td.style.textAlign = "right"; }
        fr.appendChild(td);
      });
      tf.appendChild(fr); t.appendChild(tf);
    }
    wrap.appendChild(t); el.appendChild(wrap);
  }

  var renderers = { bar: renderBar, line: renderLine, range: renderRange, sankey: renderSankey, table: renderTable };

  function mount(el, spec) {
    if (!el || !spec) return;
    if (el.__yhRO) el.__yhRO.disconnect();
    el.innerHTML = "";
    var render = function () {
      el.innerHTML = "";
      var fn = renderers[spec.type];
      try { if (fn) fn(el, spec); }
      catch (e) { el.textContent = "CHART ERROR: " + e.message; console.error(e); }
    };
    render();
    if (window.ResizeObserver) {
      var last = el.clientWidth;
      var ro = new ResizeObserver(function () {
        var now = el.clientWidth;
        if (Math.abs(now - last) > 2) {
          last = now;
          window.requestAnimationFrame(render);
        }
      });
      ro.observe(el);
      el.__yhRO = ro;
    }
  }

  window.YHCharts = { mount: mount, renderers: renderers };
})();
