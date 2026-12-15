#!/usr/bin/env python3
"""把 src/content/chapters/ch*.yaml 渲染为 8 个静态章页。

模板：tools/chapter.template.html
输出：prototype/site-v3/chapter-01…08.html
只读 src/content/chapters/*.yaml、decisions.yaml、risks.yaml、register/*。
"""

from __future__ import annotations

import glob
import html
import os
import re

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SRC = os.path.join(ROOT, "src")
BASE = os.path.abspath(os.path.join(HERE, ".."))
TEMPLATE = os.path.join(HERE, "chapter.template.html")


def load(path):
    with open(path, encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def attr(value):
    return html.escape(str(value or ""), quote=True)


EXT = re.compile(r'<a\b[^>]*href="(https?://[^"]+)"[^>]*>(.*?)</a>', re.S | re.I)


def strip_external(text):
    def repl(m):
        host = re.sub(r"^https?://", "", m.group(1)).split("/")[0]
        return f'<span class="cite">{html.escape(host)} · 外链已移除</span>'
    return EXT.sub(repl, text)


# ---------------------------------------------------------------- 章节元数据

CHAPTERS = {
    1: {"file": "ch1.yaml", "page": "chapter-01.html", "vol": ("v1", "01", "卷一 立题与需求", "volume-01.html"),
        "kicker": "总论 / THESIS", "anchor": "s1-1"},
    2: {"file": "ch2.yaml", "page": "chapter-02.html", "vol": ("v1", "01", "卷一 立题与需求", "volume-01.html"),
        "kicker": "需求基线 / REQUIREMENTS", "anchor": "s2-1"},
    3: {"file": "ch3.yaml", "page": "chapter-03.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "核心系统 / CORE SYSTEM", "anchor": "s3-1"},
    4: {"file": "ch4.yaml", "page": "chapter-04.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "头盔与输入 / HMD & INPUT", "anchor": "s4-1"},
    5: {"file": "ch5.yaml", "page": "chapter-05.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "专题研究 / DBD & ION WIND", "anchor": "s5-1"},
    6: {"file": "ch6.yaml", "page": "chapter-06.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "辅助方案 / AUXILIARY", "anchor": "s6-1"},
    7: {"file": "ch7.yaml", "page": "chapter-07.html", "vol": ("v3", "03", "卷三 总体与流程", "volume-03.html"),
        "kicker": "总体架构 / ARCHITECTURE", "anchor": "s7-1"},
    8: {"file": "ch8.yaml", "page": "chapter-08.html", "vol": ("v3", "03", "卷三 总体与流程", "volume-03.html"),
        "kicker": "研发流程 / PROCESS", "anchor": "s8-1"},
}

VOL_OF = {1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3}

# 8 张设计图版按章分配，图版本体在 assets/plates/
PLATES = {
    1: ("02-exploded", "分层爆炸与模块清单", "9 个可分离模块；壳体 66.0 kg（E）与整机 127.0 kg（V）的质量闭合。"),
    2: ("08-mass", "质量分配与敏感性", "127.0 kg 分项堆叠、壳体 / 载体 / 余量，以及 140 kg 上限下的载体敏感性。"),
    3: ("06-power-flow", "功率流与续航", "行走 900 W 能流、模式功率表与 3 kWh 能量账本。"),
    4: ("07-control", "控制架构与降级", "任务 / 智能 / 运动 / 实时 / 执行五层，独立安全层与降级路径。"),
    5: ("05-thermal", "热管理与排热能力", "液冷回路、排热能力 440 / 880 / 1600 W 与温度链。"),
    6: ("04-quick-release", "5 点快拆与 3+2+1", "A–A 剖面、背板内侧布局与分钟级拆装顺序。"),
    7: ("03-load-path", "承力路径与接口载荷", "肩背 → 背架 → 髋 → 快拆 → 骨盆；1.25 kN 自重与 3.1 kN 单侧载荷（E）。"),
    8: ("01-three-view", "三视图与总体包络", "正 / 侧 / 背三视图、3+2+1 接口与 5 点快拆位置（NTS）。"),
}

CHARTS = {
    "mass": ("整机质量分项", "KG / MASS · 127.0 KG（V）",
             "壳体 66.0 kg（E）+ 载体 45.0 kg（E）+ 未分配余量 16.0 kg（E）= 127.0 kg（V）；140 kg 为单一硬上限（暂定）。"),
    "power": ("功率–续航", "KW → H / ENERGY",
              "3.0 kWh 包 / 2.7 kWh 可用（90% DoD，E）；行走 0.9 kW ≈ 3.0 h，奔跑 2.0 kW ≈ 1.35 h（E）。"),
    "cost": ("成本结构（A 案 BOM）", "万元 / DIRECT COST（E）",
             "A 案直接成本 31.0–79.1 万元（E，未询价）；NRE 30–90 万元单列，载体 ≤18.8 万元。"),
    "risk": ("风险暴露（L×I）", "分 / RELATIVE SCORE（E）",
             "评审用相对分值，不是概率；R-C02 与 R-PLAT 最高 20 分，处理方式见决策 / 风险页。"),
}

CHART_SECTIONS = {
    1: ("1.7", ["mass", "power", "cost", "risk"]),
    2: ("2.19", ["mass", "power", "cost", "risk"]),
}

TBD_NAMES = {
    "PWR": "混合动力架构", "ENV-L": "陆地环境", "ENV-S": "天空环境", "ENV-M": "海洋环境",
    "ENV-C": "跨环境共用方案", "ENV-F": "远期 / 非当前工程目标", "ENV-P": "验证优先级",
    "ARCH": "平台形态与总体架构", "PROC": "流程节点", "COMMON": "跨流程共用项",
}


# ---------------------------------------------------------------- 组件

def render_callout(block):
    kind = block.get("kind", "note")
    label = {"idea": "原始想法 / USER NOTE", "concl": "结论 / CONCLUSION"}.get(kind, "说明 / NOTE")
    cls = "idea" if kind == "idea" else ("concl" if kind == "concl" else "note")
    return (
        f'<div class="callout {cls}"><span class="co-label">{label}</span>'
        f'{strip_external(block.get("text", ""))}</div>'
    )


def render_table(block, num, idx):
    headers = block.get("headers") or []
    rows = block.get("rows") or []
    widths = block.get("widths") or []
    cls = block.get("cls") or ""
    caption = block.get("caption") or (headers[0] if headers else "指标")
    colgroup = ""
    if widths:
        cols = "".join(f'<col style="width:{attr(w)}">' for w in widths)
        colgroup = f"<colgroup>{cols}</colgroup>"
    head = "".join(f'<th scope="col">{h}</th>' for h in headers)
    body = "".join(
        "<tr>" + "".join(f"<td>{strip_external(str(cell))}</td>" for cell in row) + "</tr>" for row in rows
    )
    return (
        '<div class="table-wrap">'
        f'<div class="table-head"><span>表 {num}-{idx} · {html.escape(str(caption))}</span>'
        f'<span>{len(rows)} 项</span><span class="scroll-hint">← 横向滑动查看全部列 →</span></div>'
        f'<table class="data metrics {attr(cls)}">{colgroup}<thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'
        "</div>"
    )


def render_tbd(group, counts):
    count = counts.get(group, 0)
    name = TBD_NAMES.get(group, group)
    return (
        '<div class="tbd-note">'
        f'<span>本节尚有 <b>{count}</b> 条待确认 / 待补充项，登记于 <b>{attr(group)}</b> 组（{attr(name)}）。</span>'
        f'<a href="register.html?g={attr(group)}" data-nav>打开登记控制台 →</a>'
        "</div>"
    )


def render_overview(sections):
    cards = []
    for s in sections:
        title = str(s.get("title", ""))
        m = re.match(r"^(RD-\d+)\s*(.*)$", title)
        if not m:
            continue
        cards.append(
            f'<a href="#{attr(s.get("id"))}"><b>{attr(m.group(1))}</b>'
            f'<span>{html.escape(m.group(2))}</span></a>'
        )
    if not cards:
        return ""
    return ('<div class="rd-grid" role="list">' + "".join(cards) + "</div>"
            '<p class="annot" style="margin-top:8px">16 个需求域；每域末尾给出登记组入口，正文不隐藏待确认项。</p>')


def render_steps(block):
    items = block.get("items") or []
    out = ['<div class="steps">']
    for it in items:
        no = html.escape(str(it.get("no", "")))
        text = strip_external(str(it.get("text", "")))
        tbd = it.get("tbd")
        out.append(
            f'<div class="step"><span class="no">{no}</span><div><p>{text}</p>'
            + (f'<span class="step-tbd">{html.escape(str(tbd))}</span>' if tbd else "")
            + "</div></div>"
        )
    out.append("</div>")
    return "".join(out)


def plate_slot(num, extra=""):
    file, name, desc = PLATES[num]
    return (
        f'<figure class="slot slot-figure" data-slot="figure" data-src="assets/plates/{file}.svg" '
        f'data-alt="{attr(name)}：{attr(desc)}" data-label="设计图版 · {attr(name)}">'
        f'<div class="slot-head"><span>PLATE {file[:2]} / {attr(name)}</span><span>1600 × 1000 · SVG</span>'
        f'<span data-slot-state>按需加载</span><span class="slot-hint">← 横向滑动 →</span></div>'
        f'<div class="slot-body"><div class="slot-skel"><b>DESIGN PLATE / {file[:2]}</b>'
        f'进入视口后载入本地 SVG 图版<small>{html.escape(desc)}</small></div></div>'
        f'<div class="slot-foot"><span>{html.escape(desc)}{extra}</span>'
        f'<span class="slot-actions"><a href="assets/plates/{file}.svg" target="_blank" rel="noopener">查看原图 ↗</a></span></div>'
        "</figure>"
    )


def model_slot():
    return (
        '<div class="slot slot-3d" data-slot="model" data-view="iso" data-explode="0.55" data-compact="1" data-label="整机 2.5D 演示">'
        '<div class="slot-head"><span>MODEL / 整机 · 2.5D</span><span>CSS 3D · 0 WEBGL</span>'
        '<span data-slot-state>按需加载</span></div>'
        '<div class="slot-body"><div class="slot-skel"><b>2.5D ASSEMBLY / 整机</b>'
        '进入视口后载入 8 图层 + 10 热点<small>改编自 prototype/model-3d · 不使用 WebGL</small></div></div>'
        '<div class="slot-foot"><span>图层 08 · 热点 10 · 可拖动 / 方向键旋转 · F 降级平铺；首屏不加载。</span>'
        '<span class="slot-actions"><a href="assets/plates/02-exploded.svg" target="_blank" rel="noopener">对照爆炸图版 ↗</a></span></div>'
        "</div>"
    )


def chart_slot(key):
    title, sub, note = CHARTS[key]
    return (
        f'<figure class="chart-slot" data-chart="{key}" data-title="{attr(title)}" '
        f'data-sub="{attr(sub)}" data-note="{attr(note)}">'
        '<div class="chart-loading">图表按需加载 · YHCharts</div></figure>'
    )


# ---------------------------------------------------------------- 图

def figure_ch1():
    return """
<figure class="figure" id="fig-architecture">
  <div class="figure-head"><span>FIG. 01 / 系统总体架构</span><span>依据原稿 1.6 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 440" role="img" aria-label="系统总体架构示意：穿戴者与操控者经信息输入、AI 辅助与运动控制形成指令闭环，能源系统向动力系统供能，动力驱动执行器与骨架，环境适应、热管理与通信作为支撑。">
    <defs>
      <marker id="a1" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#ff3b30" opacity=".8"/></marker>
      <marker id="a2" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#8d939b" opacity=".7"/></marker>
    </defs>
    <g font-family="monospace">
      <rect x="20" y="18" width="720" height="404" fill="none" stroke="#767e87" stroke-width="0.6" opacity=".3"/>
      <rect x="300" y="34" width="160" height="44" fill="rgba(216,32,43,.08)" stroke="#d8202b" stroke-width="1"/>
      <text x="380" y="62" fill="#ece9e3" font-size="16" text-anchor="middle">穿戴者 / 操控者</text>
      <rect x="40" y="118" width="190" height="56" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="52" y="142" fill="#ece9e3" font-size="14">信息输入系统</text>
      <text x="52" y="162" fill="#8d939b" font-size="11">光学 / 毫米波 / 力与压力</text>
      <rect x="290" y="118" width="180" height="56" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="302" y="142" fill="#ece9e3" font-size="14">AI 辅助系统</text>
      <text x="302" y="162" fill="#8d939b" font-size="11">本地大模型 + Agent</text>
      <rect x="530" y="118" width="190" height="56" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="542" y="142" fill="#ece9e3" font-size="14">通信与数据安全</text>
      <text x="542" y="162" fill="#8d939b" font-size="11">链路 / 权限 / 审计</text>
      <rect x="290" y="212" width="180" height="50" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="302" y="243" fill="#ece9e3" font-size="14">运动与姿态控制</text>
      <rect x="40" y="296" width="170" height="54" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="52" y="320" fill="#ece9e3" font-size="14">能源系统</text>
      <text x="52" y="340" fill="#8d939b" font-size="11">储能 / 产能 / 无线输能</text>
      <rect x="290" y="296" width="180" height="54" fill="rgba(216,32,43,.07)" stroke="#d8202b" stroke-width="1"/>
      <text x="302" y="320" fill="#ece9e3" font-size="14">动力系统</text>
      <text x="302" y="340" fill="#8d939b" font-size="11">电驱为主 + 液压 / 气压 / 弹性</text>
      <rect x="530" y="296" width="170" height="54" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="542" y="320" fill="#ece9e3" font-size="14">热管理与散热</text>
      <text x="542" y="340" fill="#8d939b" font-size="11">余热回收 / 峰值抑制</text>
      <rect x="290" y="378" width="180" height="38" fill="rgba(255,255,255,.02)" stroke="#c9ced4" stroke-width="0.9"/>
      <text x="380" y="402" fill="#ece9e3" font-size="14" text-anchor="middle">执行器与骨架 · 对外做功接口</text>
      <rect x="530" y="378" width="170" height="38" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="615" y="402" fill="#ece9e3" font-size="13" text-anchor="middle">环境适应与生命保障</text>
    </g>
    <g stroke="#ff3b30" stroke-width="1" fill="none" marker-end="url(#a1)" opacity=".9">
      <path d="M380 78 V 112"/><path d="M300 56 V 100 H 300 V 118"/><path d="M230 146 H 284"/>
      <path d="M530 146 H 476"/><path d="M380 174 V 206"/><path d="M380 262 V 290"/>
      <path d="M210 323 H 284"/><path d="M530 323 H 476"/><path d="M380 350 V 372"/>
    </g>
    <g stroke="#8d939b" stroke-width="0.8" fill="none" stroke-dasharray="4 4" marker-end="url(#a2)" opacity=".7">
      <path d="M290 398 H 20 V 56 H 294"/><path d="M700 398 H 740 V 56 H 466"/>
    </g>
  </svg>
  <figcaption>图 1：系统总体架构（依据原稿 1.6 的节点与关系重绘；实线为主链路，虚线为支撑与回流，不代表接口细节）。</figcaption>
</figure>"""


def figure_ch3():
    return """
<figure class="figure" id="fig-topology">
  <div class="figure-head"><span>FIG. 02 / 混合动力拓扑</span><span>依据原稿 3.1.1 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 430" role="img" aria-label="混合动力拓扑示意：能源系统经统一能源管理 EMS 分配到电驱、液压、气压与弹性势能四条通道，汇入关节执行器与对外做功接口，并与热管理联动。">
    <defs>
      <marker id="arr" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#ff3b30" opacity=".8"/></marker>
      <marker id="arr-dim" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#8d939b" opacity=".7"/></marker>
    </defs>
    <g stroke="#d9dde3" stroke-width="0.6" fill="none" opacity=".26"><path d="M20 28 H740"/><path d="M20 16 V 22 M740 16 V 22"/></g>
    <text x="20" y="18" fill="#8d939b" font-family="monospace" font-size="9" letter-spacing="1.6">ENERGY → EMS → CHANNELS → ACTUATION</text>
    <text x="740" y="18" fill="#8d939b" font-family="monospace" font-size="9" letter-spacing="1.6" text-anchor="end">SHEET 03 / FIG.02</text>
    <g font-family="monospace">
      <rect x="20" y="150" width="132" height="118" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.9"/>
      <text x="30" y="172" fill="#ff8b84" font-size="10" letter-spacing="1.4">01 / SOURCE</text>
      <text x="30" y="198" fill="#ece9e3" font-size="18">能源系统</text>
      <text x="30" y="222" fill="#8d939b" font-size="12">储能 · 自主产能</text>
      <text x="30" y="240" fill="#8d939b" font-size="12">无线输能</text>
      <text x="30" y="258" fill="#5c626a" font-size="9">POWER SOURCE</text>
      <rect x="186" y="132" width="168" height="154" fill="rgba(216,32,43,.07)" stroke="#d8202b" stroke-width="1"/>
      <text x="196" y="154" fill="#ff8b84" font-size="10" letter-spacing="1.4">02 / EMS</text>
      <text x="196" y="180" fill="#ece9e3" font-size="18">统一能源管理</text>
      <text x="196" y="204" fill="#8d939b" font-size="12">功率分配 · 峰值限制</text>
      <text x="196" y="222" fill="#8d939b" font-size="12">模式切换 · 状态估计</text>
      <text x="196" y="240" fill="#8d939b" font-size="12">失效隔离</text>
      <text x="196" y="268" fill="#5c626a" font-size="9">ENERGY MGMT</text>
      <text x="490" y="48" fill="#ff8b84" font-size="10" letter-spacing="1.2" text-anchor="middle">四条并行通路 · 单一 EMS 调度</text>
      <rect x="386" y="66" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="92" fill="#ece9e3" font-size="17">电驱主通道</text><text x="398" y="114" fill="#8d939b" font-size="12">稳态行进 · 精细力控</text>
      <rect x="386" y="154" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="180" fill="#ece9e3" font-size="17">液压通道</text><text x="398" y="202" fill="#8d939b" font-size="12">短时大负载 · 冲击吸收</text>
      <rect x="386" y="242" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="268" fill="#ece9e3" font-size="17">气压通道</text><text x="398" y="290" fill="#8d939b" font-size="12">快速启停 · 姿态微调</text>
      <rect x="386" y="330" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="356" fill="#ece9e3" font-size="17">弹性势能通道</text><text x="398" y="378" fill="#8d939b" font-size="12">能量回收 · 缓冲减振</text>
      <rect x="628" y="150" width="112" height="118" fill="rgba(255,255,255,.02)" stroke="#c9ced4" stroke-width="0.9"/>
      <text x="638" y="172" fill="#ff8b84" font-size="10" letter-spacing="1.4">03 / OUTPUT</text>
      <text x="638" y="198" fill="#ece9e3" font-size="17">关节执行器</text>
      <text x="638" y="220" fill="#8d939b" font-size="12">对外做功接口</text>
      <text x="638" y="238" fill="#8d939b" font-size="12">快换法兰 / 耦合器</text>
      <text x="638" y="258" fill="#5c626a" font-size="9">ACTUATION</text>
    </g>
    <g stroke="#ff3b30" stroke-width="1" fill="none" marker-end="url(#arr)" opacity=".9">
      <path d="M152 209 H 180"/><path d="M354 178 C 370 178, 370 98, 380 98"/><path d="M354 198 C 370 198, 370 186, 380 186"/>
      <path d="M354 218 C 370 218, 370 274, 380 274"/><path d="M354 238 C 370 238, 370 362, 380 362"/>
      <path d="M596 98 C 614 98, 614 178, 622 178"/><path d="M596 186 H 622"/>
      <path d="M596 274 C 614 274, 614 218, 622 218"/><path d="M596 362 C 614 362, 614 246, 622 246"/>
    </g>
    <g stroke="#8d939b" stroke-width="0.8" fill="none" stroke-dasharray="4 4" marker-end="url(#arr-dim)" opacity=".7">
      <path d="M684 268 V 404 H 270 V 292"/>
    </g>
    <text x="490" y="420" fill="#8d939b" font-family="monospace" font-size="10" letter-spacing="1.4" text-anchor="middle">热管理联动 / THERMAL LOOP</text>
    <g fill="#ff3b30"><circle cx="152" cy="209" r="2.2"/><circle cx="354" cy="208" r="2.2"/><circle cx="596" cy="208" r="2.2"/></g>
  </svg>
  <figcaption>图 2：混合动力拓扑（依据原稿 3.1.1 的通道与调度表述重绘；仅为结构示意，不代表接口细节与真实管路）。</figcaption>
</figure>"""


def figure_ch5():
    return """
<figure class="figure" id="fig-dbd">
  <div class="figure-head"><span>FIG. 05 / DBD 离子风原理与位置</span><span>依据 5.1.2 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 280" role="img" aria-label="DBD 离子风原理示意：高压交流电源驱动介质阻挡放电，电离空气产生离子风，流经发热面带走热量；在整机中作为热管理辅助模块。">
    <g font-family="monospace">
      <text x="20" y="20" fill="#8d939b" font-size="9" letter-spacing="1.6">HV AC → DBD → ION WIND → HEAT SINK</text>
      <rect x="20" y="96" width="150" height="76" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.9"/>
      <text x="32" y="120" fill="#ff8b84" font-size="9" letter-spacing="1.4">01 / 电源</text>
      <text x="32" y="144" fill="#ece9e3" font-size="15">高压交流</text>
      <text x="32" y="162" fill="#8d939b" font-size="11">kV 级 · 低电流</text>

      <rect x="206" y="70" width="230" height="128" fill="rgba(216,32,43,.06)" stroke="#d8202b" stroke-width="1"/>
      <text x="218" y="92" fill="#ff8b84" font-size="9" letter-spacing="1.4">02 / DBD 放电区</text>
      <line x1="218" y1="112" x2="424" y2="112" stroke="#c9ced4" stroke-width="2"/>
      <line x1="218" y1="150" x2="424" y2="150" stroke="#c9ced4" stroke-width="2"/>
      <rect x="218" y="112" width="206" height="10" fill="rgba(55,211,232,.16)" stroke="#37d3e8" stroke-width=".8"/>
      <text x="321" y="134" fill="#37d3e8" font-size="10" text-anchor="middle">绝缘介质层</text>
      <g stroke="#ff3b30" stroke-width=".8" opacity=".8">
        <path d="M250 122 V 148"/><path d="M286 122 V 148"/><path d="M322 122 V 148"/><path d="M358 122 V 148"/><path d="M394 122 V 148"/>
      </g>
      <text x="321" y="176" fill="#8d939b" font-size="10" text-anchor="middle">电离空气 · 无机械运动部件</text>

      <rect x="486" y="96" width="120" height="76" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.9"/>
      <text x="498" y="120" fill="#ff8b84" font-size="9" letter-spacing="1.4">03 / 离子风</text>
      <text x="498" y="144" fill="#ece9e3" font-size="15">EHD 气流</text>
      <text x="498" y="162" fill="#8d939b" font-size="11">薄型 · 低噪</text>

      <rect x="646" y="96" width="94" height="76" fill="rgba(255,106,19,.07)" stroke="#ff6a13" stroke-width="1"/>
      <text x="656" y="120" fill="#ff8b84" font-size="9" letter-spacing="1.4">04 / 热</text>
      <text x="656" y="144" fill="#ece9e3" font-size="15">发热面</text>
      <text x="656" y="162" fill="#8d939b" font-size="11">辅助排热</text>

      <text x="20" y="232" fill="#8d939b" font-size="10">定位：作为热管理辅助模块（5.1.6），不作为主动力源（5.1.5）；</text>
      <text x="20" y="250" fill="#8d939b" font-size="10">关键限制：千伏级高压、臭氧与积尘、极高热流密度下能力不足（5.1.8）。</text>
    </g>
    <g stroke="#ff3b30" stroke-width="1.2" fill="none">
      <path d="M172 134 H 200"/><path d="M438 134 H 480"/><path d="M608 134 H 640"/>
      <path d="M204 126 l-8 8 8 8" opacity=".9"/><path d="M482 126 l-8 8 8 8" opacity=".9"/><path d="M642 126 l-8 8 8 8" opacity=".9"/>
    </g>
  </svg>
  <figcaption>图 5：DBD 离子风原理与在整机中的位置（依据 5.1.2–5.1.8 的文字重绘；结构示意，不代表真实电极与流道）。</figcaption>
</figure>"""


def figure_ch7():
    return """
<figure class="figure" id="fig-three-layer">
  <div class="figure-head"><span>FIG. 07 / 三层解耦架构</span><span>依据原稿 7.3 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 330" role="img" aria-label="三层解耦架构示意：任务层负责目标与载荷，智能层负责感知与决策，执行层由标准化载体与外挂壳体承担；层间以标准接口解耦。">
    <g font-family="monospace">
      <rect x="20" y="20" width="720" height="290" fill="none" stroke="#767e87" stroke-width=".6" opacity=".28"/>
      <rect x="60" y="42" width="480" height="64" fill="rgba(216,32,43,.06)" stroke="#d8202b" stroke-width="1"/>
      <text x="74" y="64" fill="#ff8b84" font-size="9" letter-spacing="1.4">L1 / 任务层</text>
      <text x="74" y="88" fill="#ece9e3" font-size="16">任务目标 · 作业载荷 · 环境等级</text>
      <text x="566" y="78" fill="#8d939b" font-size="10" text-anchor="end">不绑定具体机体</text>

      <rect x="60" y="128" width="480" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width=".9"/>
      <text x="74" y="150" fill="#ff8b84" font-size="9" letter-spacing="1.4">L2 / 智能层</text>
      <text x="74" y="174" fill="#ece9e3" font-size="16">感知 · 意图识别 · 规划与降级</text>
      <text x="566" y="164" fill="#8d939b" font-size="10" text-anchor="end">可按算力替换</text>

      <rect x="60" y="214" width="480" height="70" fill="rgba(255,255,255,.02)" stroke="#c9ced4" stroke-width="1"/>
      <text x="74" y="236" fill="#ff8b84" font-size="9" letter-spacing="1.4">L3 / 执行层</text>
      <text x="74" y="260" fill="#ece9e3" font-size="16">标准化内骨架载体 + 外挂任务壳体</text>
      <text x="74" y="276" fill="#8d939b" font-size="10">壳体 0 执行器 · 3 + 2 + 1 接口 · 5 点快拆</text>

      <rect x="592" y="42" width="128" height="242" fill="rgba(55,211,232,.04)" stroke="#37d3e8" stroke-width=".9" stroke-dasharray="5 4"/>
      <text x="656" y="72" fill="#37d3e8" font-size="10" text-anchor="middle">标准接口</text>
      <text x="656" y="92" fill="#8d939b" font-size="9" text-anchor="middle">机械 / 电气 / 数据 / 热</text>
      <text x="656" y="140" fill="#8d939b" font-size="9" text-anchor="middle">层间解耦</text>
      <text x="656" y="158" fill="#8d939b" font-size="9" text-anchor="middle">单体可替换</text>
      <text x="656" y="206" fill="#8d939b" font-size="9" text-anchor="middle">不直接操控</text>
      <text x="656" y="224" fill="#8d939b" font-size="9" text-anchor="middle">人体关节</text>
    </g>
    <g stroke="#ff3b30" stroke-width="1" fill="none">
      <path d="M300 106 V 124"/><path d="M300 192 V 210"/>
      <path d="M292 118 l8 8 8 -8"/><path d="M292 204 l8 8 8 -8"/>
    </g>
  </svg>
  <figcaption>图 7：三层解耦架构（依据原稿 7.3–7.5 重绘；层间接口为概念划分，不代表已冻结协议）。</figcaption>
</figure>"""


def figure_ch8():
    return """
<figure class="figure" id="fig-phases">
  <div class="figure-head"><span>FIG. 08 / 四阶段研发流程</span><span>依据原稿 8.1–8.2 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 260" role="img" aria-label="研发流程四阶段示意：人体适配（步骤 1–4）、骨架驱动（5–9）、传感控制（10–11）、样机验证（12–18），逐阶段设置准出条件。">
    <g font-family="monospace">
      <text x="20" y="18" fill="#8d939b" font-size="9" letter-spacing="1.6">PHASE 1 → 2 → 3 → 4 / GATE REVIEW AT EACH STEP</text>
      <rect x="20" y="40" width="168" height="130" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width=".9"/>
      <text x="32" y="62" fill="#ff8b84" font-size="9" letter-spacing="1.2">PHASE 01</text>
      <text x="32" y="88" fill="#ece9e3" font-size="15">人体适配</text>
      <text x="32" y="110" fill="#8d939b" font-size="10">步骤 1–4</text>
      <text x="32" y="132" fill="#8d939b" font-size="9">用途 · 人群 · 自由度</text>
      <text x="32" y="148" fill="#8d939b" font-size="9">力传递路径</text>

      <rect x="204" y="40" width="168" height="130" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width=".9"/>
      <text x="216" y="62" fill="#ff8b84" font-size="9" letter-spacing="1.2">PHASE 02</text>
      <text x="216" y="88" fill="#ece9e3" font-size="15">骨架驱动</text>
      <text x="216" y="110" fill="#8d939b" font-size="10">步骤 5–9</text>
      <text x="216" y="132" fill="#8d939b" font-size="9">三维布局 · 驱动方式</text>
      <text x="216" y="148" fill="#8d939b" font-size="9">力矩 · 强度校核</text>

      <rect x="388" y="40" width="168" height="130" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width=".9"/>
      <text x="400" y="62" fill="#ff8b84" font-size="9" letter-spacing="1.2">PHASE 03</text>
      <text x="400" y="88" fill="#ece9e3" font-size="15">传感控制</text>
      <text x="400" y="110" fill="#8d939b" font-size="10">步骤 10–11</text>
      <text x="400" y="132" fill="#8d939b" font-size="9">编码器 / IMU / 力</text>
      <text x="400" y="148" fill="#8d939b" font-size="9">透明跟随 · 比例助力</text>

      <rect x="572" y="40" width="168" height="130" fill="rgba(216,32,43,.06)" stroke="#d8202b" stroke-width="1"/>
      <text x="584" y="62" fill="#ff8b84" font-size="9" letter-spacing="1.2">PHASE 04</text>
      <text x="584" y="88" fill="#ece9e3" font-size="15">样机验证</text>
      <text x="584" y="110" fill="#8d939b" font-size="10">步骤 12–18</text>
      <text x="584" y="132" fill="#8d939b" font-size="9">单关节 · 整机 · 真人</text>
      <text x="584" y="148" fill="#8d939b" font-size="9">场景 · 迭代 · 生产文件</text>

      <text x="20" y="200" fill="#8d939b" font-size="10">准出条件：每阶段结束需给出可复算的记录与待填项清单；未通过不进入下一阶段。</text>
      <text x="20" y="220" fill="#8d939b" font-size="10">18 个步骤的待填写项登记于 PROC / COMMON 组，正文保留“待填写”标记，不伪造结论。</text>
    </g>
    <g stroke="#ff3b30" stroke-width="1" fill="none">
      <path d="M188 105 H 200"/><path d="M372 105 H 384"/><path d="M556 105 H 568"/>
      <path d="M194 99 l6 6 -6 6"/><path d="M378 99 l6 6 -6 6"/><path d="M562 99 l6 6 -6 6"/>
    </g>
  </svg>
  <figcaption>图 8：四阶段研发流程（依据原稿 8.1 的 18 步与 8.2 的阶段划分重绘；准出条件为建议稿，待评审）。</figcaption>
</figure>"""


FIGURES = {1: figure_ch1, 3: figure_ch3, 5: figure_ch5, 7: figure_ch7, 8: figure_ch8}


def chapter_matches(value, num):
    text = str(value or "").strip()
    return bool(re.match(rf"^{num}([.\s/]|$)", text))


def main():
    template = open(TEMPLATE, encoding="utf-8").read()
    decisions = load(os.path.join(SRC, "content", "decisions.yaml")) or []
    risks = load(os.path.join(SRC, "content", "risks.yaml")) or []
    register = [load(p) for p in glob.glob(os.path.join(SRC, "register", "*", "*.yaml"))]
    counts = {}
    for row in register:
        counts[row.get("group", "")] = counts.get(row.get("group", ""), 0) + 1

    for num, meta in CHAPTERS.items():
        chap = load(os.path.join(SRC, "content", "chapters", meta["file"]))
        title = chap.get("title", "")
        ch_items = [r for r in register if chapter_matches(r.get("chapter"), num)]
        ch_p0 = [r for r in ch_items if r.get("prio") == "P0"]
        ch_groups = {}
        for row in ch_items:
            ch_groups[row.get("group", "")] = ch_groups.get(row.get("group", ""), 0) + 1
        group_pairs = sorted(ch_groups.items(), key=lambda x: -x[1])

        toc, article, section_meta, mini_parts = [], [], [], []
        table_idx = 0
        slot_pending = True
        section_count = 0
        preamble = []
        chart_key, chart_keys = CHART_SECTIONS.get(num, ("", []))
        for section in chap.get("sections", []):
            sid = section.get("id")
            sec_num = section.get("num")
            sec_title = section.get("title", "")
            short = re.split(r"[（(]", sec_title)[0]
            if not sec_num:
                for block in section.get("blocks", []):
                    if block.get("t") == "callout":
                        preamble.append(render_callout(block))
                continue
            toc.append(
                f'<a href="#{attr(sid)}"><span class="n">{attr(sec_num)}</span><span>{attr(short)}</span></a>'
            )
            subs = [b for b in section.get("blocks", []) if b.get("t") == "h4"]
            if subs:
                toc.append('<div class="toc-sub">')
                for sub in subs:
                    sub_id = sub.get("id") or f"{sid}-h{subs.index(sub) + 1}"
                    toc.append(f'<a href="#{attr(sub_id)}">{html.escape(str(sub.get("title")))}</a>')
                toc.append("</div>")
            section_meta.append({"id": sid, "num": sec_num, "title": short, "subs": len(subs)})
            article.append(
                f'<h2 id="{attr(sid)}"><span class="sec-num">{attr(sec_num)}</span>{html.escape(short)}</h2>'
            )
            h4_idx = 0
            for block in section.get("blocks", []):
                kind = block.get("t")
                if kind == "h4":
                    h4_idx += 1
                    h4_id = block.get("id") or f"{sid}-h{h4_idx}"
                    parts = str(block.get("title", "")).split(" ")
                    if len(parts) > 1 and re.match(r"^\d+(\.\d+)+$", parts[0]):
                        head, rest = parts[0], " ".join(parts[1:])
                    else:
                        head, rest = "", str(block.get("title", ""))
                    cls = f' class="{attr(block.get("cls"))}"' if block.get("cls") else ""
                    article.append(
                        f'<h3 id="{attr(h4_id)}"{cls}>'
                        + (f'<span class="h4-num">{attr(head)}</span>' if head else "")
                        + f'{html.escape(rest)}</h3>'
                    )
                elif kind == "p":
                    text = re.sub(r'href="#reg-([A-Za-z0-9]+)"', r'href="register.html?g=\1" data-nav', block.get("text", ""))
                    cls = f' class="{attr(block.get("cls"))}"' if block.get("cls") else ""
                    article.append(f"<p{cls}>{strip_external(text)}</p>")
                elif kind == "callout":
                    article.append(render_callout(block))
                elif kind == "ul":
                    cls = ' class="list' + (' is-ol' if False else '') + '"'
                    article.append('<ul class="list">' + "".join(f"<li>{strip_external(str(i))}</li>" for i in block.get("items", [])) + "</ul>")
                elif kind == "ol":
                    article.append('<ol class="list is-ol">' + "".join(f"<li>{strip_external(str(i))}</li>" for i in block.get("items", [])) + "</ol>")
                elif kind == "table":
                    table_idx += 1
                    article.append(render_table(block, num, table_idx))
                elif kind == "mermaid":
                    fn = FIGURES.get(num)
                    if fn:
                        article.append(fn())
                elif kind == "tbdnote":
                    article.append(render_tbd(block.get("group", ""), counts))
                elif kind == "overview":
                    article.append(render_overview([s for s in chap.get("sections", []) if s.get("num")]))
                elif kind == "steps":
                    article.append(render_steps(block))
                else:
                    article.append(f"<p>（未渲染内容块：{html.escape(str(kind))}）</p>")
            if chart_key and str(sec_num) == chart_key:
                article.extend(chart_slot(k) for k in chart_keys)
            section_count += 1
            if slot_pending and section_count >= 2:
                article.append(plate_slot(num))
                article.append(model_slot())
                slot_pending = False

        related_decisions = [d for d in decisions if chapter_matches(d.get("chapter"), num)]
        related_risks = [r for r in risks if chapter_matches(r.get("chapter"), num)]
        open_dec = [d for d in related_decisions if d.get("status") == "待决"]
        dec_links = "".join(
            f'<a href="decisions.html#decisions-{attr(d["id"])}" data-nav><b>{attr(d["id"])}</b>'
            f'<span>{html.escape(str(d["title"]))} · {attr(d["status"])}</span></a>'
            for d in related_decisions
        ) or '<p class="annot">本章暂无关联决策</p>'
        risk_links = "".join(
            f'<a href="decisions.html#risk-{attr(str(r["id"]).lower())}" data-nav><b>{attr(r["id"])}</b>'
            f'<span>{html.escape(str(r["desc"])[:26])}…</span></a>'
            for r in related_risks
        ) or '<p class="annot">本章暂无关联风险</p>'
        reg_links = "".join(
            f'<a href="register.html?g={code}" data-nav><b>{code}</b><span>{n} 条 · 待确认 / 待补充</span></a>'
            for code, n in group_pairs[:6]
        ) or '<p class="annot">本章暂无登记项</p>'
        ctx_toc = "".join(
            f'<a href="#{attr(s["id"])}"><span>{attr(s["num"])} {html.escape(s["title"])}</span><span>{s["subs"]}</span></a>'
            for s in section_meta
        )
        for s in section_meta:
            mini_parts.append(
                f'<a href="#{attr(s["id"])}"><small>{attr(s["num"])}</small><span>{html.escape(s["title"])}</span></a>'
            )
            sec = next(x for x in chap["sections"] if x.get("id") == s["id"])
            hi = 0
            for block in sec.get("blocks", []):
                if block.get("t") == "h4":
                    hi += 1
                    sub_id = block.get("id") or f"{s['id']}-h{hi}"
                    mini_parts.append(
                        f'<a class="sub" href="#{attr(sub_id)}"><small></small><span>{html.escape(str(block.get("title", "")))}</span></a>'
                    )
        total_subs = sum(m["subs"] for m in section_meta)
        reg_summary = (f"{group_pairs[0][0]} {group_pairs[0][1]} 项登记" if group_pairs else "0 项登记")
        chars = sum(len(str(b.get("text", ""))) + sum(len(str(i)) for i in b.get("items", []))
                    for s in chap.get("sections", []) for b in s.get("blocks", []))
        minutes = max(4, round(chars / 480))

        prev_num = num - 1 if num > 1 else None
        next_num = num + 1 if num < 8 else None

        def nav(num_other, label):
            if not num_other:
                href = meta["vol"][3] if num == 1 else f'volume-{VOL_OF[num]:02d}.html'
                return f'<a href="{href}" data-nav><span>{label}</span>{meta["vol"][2]}</a>'
            other = CHAPTERS.get(num_other)
            href = other["page"] if other else f'volume-{VOL_OF[num_other]:02d}.html'
            return f'<a href="{href}" data-nav><span>{label}</span>第 {num_other} 章</a>'

        prev_html = nav(prev_num, "← 上一章")
        next_html = nav(next_num, "下一章 →")
        vol = meta["vol"]

        out = template
        for key, value in {
            "TITLE": f"第 {num} 章 {title} · 业火红莲方案册",
            "DESC": f"第 {num} 章 {title}：{chap.get('badge', {}).get('text', '')}；静态章页，含目录、图版、图表与登记入口。",
            "CSS": "assets/b/chapter.css",
            "JS": "assets/b/chapter.js",
            "NUM": str(num),
            "NUM2": f"{num:02d}",
            "CH_TITLE": title,
            "KICKER": meta["kicker"],
            "VOL_PAGE": vol[3],
            "VOL_TITLE": vol[2],
            "SEC_COUNT": str(len(section_meta)),
            "SUBS": str(total_subs),
            "MIN": str(minutes),
            "REG_SUMMARY": reg_summary,
            "RISK_COUNT": str(len(related_risks)),
            "CH_PAGE": meta["page"],
            "SRC": meta["file"],
            "ANCHOR": meta["anchor"],
            "TOC": "\n".join(toc),
            "MINITOC": "\n".join(mini_parts),
            "ARTICLE": "\n".join(preamble + article),
            "CTX_TOC": ctx_toc,
            "CTX_DECISIONS": dec_links,
            "CTX_RISKS": risk_links,
            "CTX_REGISTER": reg_links,
            "ITEM_COUNT": str(len(ch_items)),
            "P0": str(len(ch_p0)),
            "OPEN_DEC": (f'{open_dec[0]["id"]} 待决' if open_dec else "无"),
            "PREV": prev_html,
            "NEXT": next_html,
        }.items():
            out = out.replace("{{" + key + "}}", value)
        path = os.path.join(BASE, meta["page"])
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(out)
        print(f'{meta["page"]:<18}{len(out.encode()):>7} B  · {len(section_meta)} 节 · {total_subs} 小节 · 登记 {len(ch_items)} / P0 {len(ch_p0)}')


if __name__ == "__main__":
    main()
