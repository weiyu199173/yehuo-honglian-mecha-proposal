#!/usr/bin/env python3
"""把第 3 章 YAML 渲染为 chapter.html（静态 HTML，无运行时渲染）。

模板：tools/chapter.template.html
输出：prototype/site-v2/chapter.html
只读 src/content/chapters/ch3.yaml、decisions.yaml、risks.yaml、register/*。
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
OUT = os.path.join(ROOT, "prototype", "site-v2")
TEMPLATE = os.path.join(HERE, "chapter.template.html")
BASE = OUT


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


def render_callout(block):
    kind = block.get("kind", "note")
    label = "原始想法 / USER NOTE" if kind == "idea" else "说明 / NOTE"
    return (
        f'<div class="callout {kind}"><span class="co-label">{label}</span>'
        f'{strip_external(block.get("text", ""))}</div>'
    )


def render_table(block):
    headers = block.get("headers") or []
    rows = block.get("rows") or []
    widths = block.get("widths") or []
    colgroup = ""
    if widths:
        cols = "".join(f'<col style="width:{attr(w)}">' for w in widths)
        colgroup = f"<colgroup>{cols}</colgroup>"
    head = "".join(f"<th scope=\"col\">{h}</th>" for h in headers)
    body = "".join(
        "<tr>" + "".join(f"<td>{strip_external(cell)}</td>" for cell in row) + "</tr>" for row in rows
    )
    return (
        '<div class="table-wrap">'
        '<div class="table-head"><span>表 3-1 · 关键指标体系</span><span>18 项 / 目标值待填</span><span class="scroll-hint">← 横向滑动查看全部列 →</span></div>'
        f'<table class="data metrics">{colgroup}<thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'
        "</div>"
    )


def render_figure():
    return """
<figure class="figure" id="fig-topology">
  <div class="figure-head"><span>FIG. 02 / 混合动力拓扑</span><span>依据原稿 3.1.1 重绘 · 非工程图</span></div>
  <svg viewBox="0 0 760 430" role="img" aria-label="混合动力拓扑示意：能源系统经统一能源管理 EMS 分配到电驱、液压、气压与弹性势能四条通道，汇入关节执行器与对外做功接口，并与热管理联动。">
    <defs>
      <marker id="arr" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0 0 L8 4 L0 8 z" fill="#ff3b30" opacity=".8"/>
      </marker>
      <marker id="arr-dim" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L8 4 L0 8 z" fill="#8d939b" opacity=".7"/>
      </marker>
    </defs>
    <g stroke="#d9dde3" stroke-width="0.6" fill="none" opacity=".26">
      <path d="M20 28 H740"/>
      <path d="M20 16 V 22 M740 16 V 22"/>
    </g>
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
      <text x="398" y="92" fill="#ece9e3" font-size="17">电驱主通道</text>
      <text x="398" y="114" fill="#8d939b" font-size="12">稳态行进 · 精细力控</text>

      <rect x="386" y="154" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="180" fill="#ece9e3" font-size="17">液压通道</text>
      <text x="398" y="202" fill="#8d939b" font-size="12">短时大负载 · 冲击吸收</text>

      <rect x="386" y="242" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="268" fill="#ece9e3" font-size="17">气压通道</text>
      <text x="398" y="290" fill="#8d939b" font-size="12">快速启停 · 姿态微调</text>

      <rect x="386" y="330" width="210" height="64" fill="rgba(255,255,255,.02)" stroke="#767e87" stroke-width="0.8"/>
      <text x="398" y="356" fill="#ece9e3" font-size="17">弹性势能通道</text>
      <text x="398" y="378" fill="#8d939b" font-size="12">能量回收 · 缓冲减振</text>

      <rect x="628" y="150" width="112" height="118" fill="rgba(255,255,255,.02)" stroke="#c9ced4" stroke-width="0.9"/>
      <text x="638" y="172" fill="#ff8b84" font-size="10" letter-spacing="1.4">03 / OUTPUT</text>
      <text x="638" y="198" fill="#ece9e3" font-size="17">关节执行器</text>
      <text x="638" y="220" fill="#8d939b" font-size="12">对外做功接口</text>
      <text x="638" y="238" fill="#8d939b" font-size="12">快换法兰 / 耦合器</text>
      <text x="638" y="258" fill="#5c626a" font-size="9">ACTUATION</text>
    </g>

    <g stroke="#ff3b30" stroke-width="1" fill="none" marker-end="url(#arr)" opacity=".9">
      <path d="M152 209 H 180"/>
      <path d="M354 178 C 370 178, 370 98, 380 98"/>
      <path d="M354 198 C 370 198, 370 186, 380 186"/>
      <path d="M354 218 C 370 218, 370 274, 380 274"/>
      <path d="M354 238 C 370 238, 370 362, 380 362"/>
      <path d="M596 98 C 614 98, 614 178, 622 178"/>
      <path d="M596 186 H 622"/>
      <path d="M596 274 C 614 274, 614 218, 622 218"/>
      <path d="M596 362 C 614 362, 614 246, 622 246"/>
    </g>
    <g stroke="#8d939b" stroke-width="0.8" fill="none" stroke-dasharray="4 4" marker-end="url(#arr-dim)" opacity=".7">
      <path d="M684 268 V 404 H 270 V 292"/>
    </g>
    <text x="490" y="420" fill="#8d939b" font-family="monospace" font-size="10" letter-spacing="1.4" text-anchor="middle">热管理联动 / THERMAL LOOP</text>
    <g fill="#ff3b30">
      <circle cx="152" cy="209" r="2.2"/><circle cx="354" cy="208" r="2.2"/><circle cx="596" cy="208" r="2.2"/>
    </g>
  </svg>
  <figcaption>图 2：混合动力拓扑（依据原稿 3.1.1 的通道与调度表述重绘；仅为结构示意，不代表接口细节与真实管路）。</figcaption>
</figure>"""


def render_tbd(group, counts):
    count = counts.get(group, 0)
    name = {
        "PWR": "混合动力架构",
        "ENV-L": "陆地环境",
        "ENV-S": "天空环境",
        "ENV-M": "海洋环境",
        "ENV-C": "跨环境共用方案",
        "ENV-F": "远期 / 非当前工程目标",
        "ENV-P": "验证优先级",
    }.get(group, group)
    return (
        '<div class="tbd-note">'
        f'<span>本节尚有 <b>{count}</b> 条待确认 / 待补充项，登记于 <b>{attr(group)}</b> 组（{attr(name)}）。</span>'
        f'<a href="register.html?g={attr(group)}" data-nav>打开登记控制台 →</a>'
        "</div>"
    )


CHAPTERS = {
    1: {"file": "ch1.yaml", "page": "chapter-01.html", "vol": ("v1", "01", "卷一 立题与需求", "volume-01.html"),
        "kicker": "总论 / THESIS", "anchor": "s1-1"},
    3: {"file": "ch3.yaml", "page": "chapter-03.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "核心系统 / CORE SYSTEM", "anchor": "s3-1"},
    6: {"file": "ch6.yaml", "page": "chapter-06.html", "vol": ("v2", "02", "卷二 分系统", "volume-02.html"),
        "kicker": "辅助方案 / AUXILIARY", "anchor": "s6-1"},
}

VOL_OF = {1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3}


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
      <path d="M380 78 V 112"/>
      <path d="M300 56 V 100 H 300 V 118"/>
      <path d="M230 146 H 284"/>
      <path d="M530 146 H 476"/>
      <path d="M380 174 V 206"/>
      <path d="M380 262 V 290"/>
      <path d="M210 323 H 284"/>
      <path d="M530 323 H 476"/>
      <path d="M380 350 V 372"/>
    </g>
    <g stroke="#8d939b" stroke-width="0.8" fill="none" stroke-dasharray="4 4" marker-end="url(#a2)" opacity=".7">
      <path d="M290 398 H 20 V 56 H 294"/>
      <path d="M700 398 H 740 V 56 H 466"/>
    </g>
  </svg>
  <figcaption>图 1：系统总体架构（依据原稿 1.6 的节点与关系重绘；实线为主链路，虚线为支撑与回流，不代表接口细节）。</figcaption>
</figure>"""


def render_table(block, num, idx):
    headers = block.get("headers") or []
    rows = block.get("rows") or []
    widths = block.get("widths") or []
    caption = block.get("caption") or (headers[0] if headers else "指标")
    colgroup = ""
    if widths:
        cols = "".join(f'<col style="width:{attr(w)}">' for w in widths)
        colgroup = f"<colgroup>{cols}</colgroup>"
    head = "".join(f"<th scope=\"col\">{h}</th>" for h in headers)
    body = "".join(
        "<tr>" + "".join(f"<td>{strip_external(cell)}</td>" for cell in row) + "</tr>" for row in rows
    )
    return (
        '<div class="table-wrap">'
        f'<div class="table-head"><span>表 {num}-{idx} · {html.escape(str(caption))}</span>'
        f'<span>{len(rows)} 项</span><span class="scroll-hint">← 横向滑动查看全部列 →</span></div>'
        f'<table class="data metrics">{colgroup}<thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'
        "</div>"
    )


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
                    toc.append(f'<a href="#{attr(sub.get("id"))}">{html.escape(sub.get("title"))}</a>')
                toc.append("</div>")
            section_meta.append({"id": sid, "num": sec_num, "title": short, "subs": len(subs)})
            article.append(
                f'<h2 id="{attr(sid)}"><span class="sec-num">{attr(sec_num)}</span>{html.escape(short)}</h2>'
            )
            for block in section.get("blocks", []):
                kind = block.get("t")
                if kind == "h4":
                    parts = block.get("title", "").split(" ")
                    article.append(
                        f'<h3 id="{attr(block.get("id"))}"><span class="h4-num">{attr(parts[0])}</span>'
                        f'{html.escape(" ".join(parts[1:]))}</h3>'
                    )
                elif kind == "p":
                    text = re.sub(r'href="#reg-([A-Za-z0-9]+)"', r'href="register.html?g=\1" data-nav', block.get("text", ""))
                    article.append(f"<p>{strip_external(text)}</p>")
                elif kind == "callout":
                    article.append(render_callout(block))
                elif kind == "ul":
                    article.append('<ul class="list">' + "".join(f"<li>{strip_external(i)}</li>" for i in block.get("items", [])) + "</ul>")
                elif kind == "ol":
                    article.append('<ol class="list is-ol">' + "".join(f"<li>{strip_external(i)}</li>" for i in block.get("items", [])) + "</ol>")
                elif kind == "table":
                    table_idx += 1
                    article.append(render_table(block, num, table_idx))
                elif kind == "mermaid":
                    article.append(figure_ch1() if num == 1 else (render_figure() if num == 3 else ""))
                elif kind == "tbdnote":
                    article.append(render_tbd(block.get("group", ""), counts))
                else:
                    article.append(f"<p>（未渲染内容块：{html.escape(str(kind))}）</p>")
            section_count += 1
            if slot_pending and section_count >= 2:
                article.append("<!--SLOT-FIGURE-->")
                slot_pending = False

        related_decisions = [d for d in decisions if chapter_matches(d.get("chapter"), num)]
        related_risks = [r for r in risks if chapter_matches(r.get("chapter"), num)]
        open_dec = [d for d in related_decisions if d.get("status") == "待决"]
        dec_links = "".join(
            f'<a href="decisions.html#decisions-{attr(d["id"])}" data-nav><b>{attr(d["id"])}</b>'
            f'<span>{html.escape(d["title"])} · {attr(d["status"])}</span></a>'
            for d in related_decisions
        ) or '<p class="annot">本章暂无关联决策</p>'
        risk_links = "".join(
            f'<a href="decisions.html#risk-{attr(r["id"].lower())}" data-nav><b>{attr(r["id"])}</b>'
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
            for block in next(x for x in chap["sections"] if x.get("id") == s["id"]).get("blocks", []):
                if block.get("t") == "h4":
                    mini_parts.append(
                        f'<a class="sub" href="#{attr(block.get("id"))}"><small></small><span>{html.escape(block.get("title", ""))}</span></a>'
                    )
        total_subs = sum(m["subs"] for m in section_meta)
        reg_summary = (f"{group_pairs[0][0]} {group_pairs[0][1]} 项登记" if group_pairs else "0 项登记")
        chars = sum(len(str(b.get("text", ""))) + sum(len(str(i)) for i in b.get("items", [])) for s in chap.get("sections", []) for b in s.get("blocks", []))
        minutes = max(4, round(chars / 480))

        prev_num = num - 1 if num > 1 else None
        next_num = num + 1 if num < 8 else None

        def nav(num_other, label):
            if not num_other:
                return f'<a href="{meta["vol"][3]}" data-nav><span>{label}</span>{meta["vol"][2]}</a>'
            other = CHAPTERS.get(num_other)
            href = other["page"] if other else f'volume-{VOL_OF[num_other]:02d}.html'
            suffix = "" if other else " · 待接入"
            return f'<a href="{href}" data-nav><span>{label}</span>第 {num_other} 章{suffix}</a>'

        prev_html = nav(prev_num, "← 上一章")
        next_html = nav(next_num, "下一章 →")
        vol = meta["vol"]

        out = template
        for key, value in {
            "TITLE": f"第 {num} 章 {title} · 业火红莲方案册",
            "DESC": f"第 {num} 章 {title}：{chap.get('badge', {}).get('text', '')}；静态样例，含目录、关联台账与登记入口。",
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
            "ARTICLE": "\n".join(preamble + article).replace("<!--SLOT-FIGURE-->", (
                '<figure class="slot slot-figure" data-slot="figure" data-src="" data-label="设计图版 · 待接入">'
                '<div class="slot-head"><span>FIG. SLOT / 设计图版</span><span>16:9</span><span data-slot-state>占位 · 待资产</span></div>'
                '<div class="slot-body"><div class="slot-skel"><b>DESIGN BOARD / 待接入</b>'
                '资产契约：data-src → webp / avif，宽度 ≥ 1600 px<small>图位已预留，替换资产不改版式与首屏预算</small></div></div>'
                '<div class="slot-foot"><span>设计图版由视觉资产线交付后替换；首屏不加载大图，进入视口才请求。</span></div>'
                '</figure>'
                '<div class="slot slot-3d" data-slot="model" data-model="" data-label="整机 3D 演示位">'
                '<div class="slot-head"><span>MODEL / 整机</span><span>2.5D PLACEHOLDER</span><span data-slot-state>占位 · 待资产</span></div>'
                '<div class="slot-body"><canvas></canvas></div>'
                '<div class="slot-foot"><span>整机模型位：data-model 指向本地 glb；与设计图版共用按需加载。</span></div>'
                '</div>'
            )),
            "SLOT_FIGURE": (
                '<figure class="slot slot-figure" data-slot="figure" data-src="" data-label="设计图版 · 待接入">'
                '<div class="slot-head"><span>FIG. SLOT / 设计图版</span><span>16:9</span><span data-slot-state>占位 · 待资产</span></div>'
                '<div class="slot-body"><div class="slot-skel"><b>DESIGN BOARD / 待接入</b>'
                '资产契约：data-src → webp / avif，宽度 ≥ 1600 px<small>图位已预留，替换资产不改版式与首屏预算</small></div></div>'
                '<div class="slot-foot"><span>设计图版由视觉资产线交付后替换；首屏不加载大图，进入视口才请求。</span></div>'
                '</figure>'
            ),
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
