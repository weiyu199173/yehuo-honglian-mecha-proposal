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
OUT = os.path.join(ROOT, "prototype", "site-v2", "chapter.html")
TEMPLATE = os.path.join(HERE, "chapter.template.html")


def load(path):
    with open(path, encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def attr(value):
    return html.escape(str(value or ""), quote=True)


def render_callout(block):
    kind = block.get("kind", "note")
    label = "原始想法 / USER NOTE" if kind == "idea" else "说明 / NOTE"
    return (
        f'<div class="callout {kind}"><span class="co-label">{label}</span>'
        f'{block.get("text", "")}</div>'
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
        "<tr>" + "".join(f"<td>{cell}</td>" for cell in row) + "</tr>" for row in rows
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


def main():
    chap = load(os.path.join(SRC, "content", "chapters", "ch3.yaml"))
    decisions = load(os.path.join(SRC, "content", "decisions.yaml")) or []
    risks = load(os.path.join(SRC, "content", "risks.yaml")) or []

    register = []
    for path in glob.glob(os.path.join(SRC, "register", "*", "*.yaml")):
        register.append(load(path))
    counts = {}
    for row in register:
        counts[row.get("group", "")] = counts.get(row.get("group", ""), 0) + 1
    ch_items = [r for r in register if str(r.get("chapter", "")).startswith("3.")]
    ch_p0 = [r for r in ch_items if r.get("prio") == "P0"]

    toc = []
    article = []
    section_meta = []

    for section in chap.get("sections", []):
        sid = section.get("id")
        num = section.get("num")
        title = section.get("title", "")
        short = re.split(r"[（(]", title)[0]
        toc.append(
            f'<a href="#{attr(sid)}"><span class="n">{attr(num)}</span><span>{attr(short)}</span></a>'
        )
        subs = [b for b in section.get("blocks", []) if b.get("t") == "h4"]
        if subs:
            toc.append('<div class="toc-sub">')
            for sub in subs:
                toc.append(f'<a href="#{attr(sub.get("id"))}">{attr(sub.get("title"))}</a>')
            toc.append("</div>")
        section_meta.append({"id": sid, "num": num, "title": short, "subs": len(subs)})
        article.append(
            f'<h2 id="{attr(sid)}"><span class="sec-num">{attr(num)}</span>{html.escape(short)}</h2>'
        )
        for block in section.get("blocks", []):
            kind = block.get("t")
            if kind == "h4":
                block_html = (
                    f'<h3 id="{attr(block.get("id"))}">'
                    f'<span class="h4-num">{attr(block.get("title", "").split(" ")[0])}</span>'
                    f'{html.escape(" ".join(block.get("title", "").split(" ")[1:]))}</h3>'
                )
                article.append(block_html)
            elif kind == "p":
                text = re.sub(r'href="#reg-([A-Za-z0-9]+)"', r'href="register.html?g=\1" data-nav', block.get("text", ""))
                article.append(f"<p>{text}</p>")
            elif kind == "callout":
                article.append(render_callout(block))
            elif kind == "ul":
                items = "".join(f"<li>{item}</li>" for item in block.get("items", []))
                article.append(f'<ul class="list">{items}</ul>')
            elif kind == "table":
                article.append(render_table(block))
            elif kind == "mermaid":
                article.append(render_figure())
            elif kind == "tbdnote":
                article.append(render_tbd(block.get("group", ""), counts))
            else:
                article.append(f"<p>（未渲染内容块：{html.escape(str(kind))}）</p>")

    related_decisions = [d for d in decisions if str(d.get("chapter", "")).startswith("3") or "TBD-PWR" in str(d.get("blocks", ""))]
    related_risks = [r for r in risks if str(r.get("chapter", "")).startswith("3")]
    dec_links = "".join(
        f'<a href="decisions.html#decisions-{attr(d["id"])}" data-nav><b>{attr(d["id"])}</b>'
        f'<span>{html.escape(d["title"])} · {attr(d["status"])}</span></a>'
        for d in related_decisions
    )
    risk_links = "".join(
        f'<a href="decisions.html#risk-{attr(r["id"].lower())}" data-nav><b>{attr(r["id"])}</b>'
        f'<span>{html.escape(str(r["desc"])[:26])}…</span></a>'
        for r in related_risks
    )
    env_groups = ["PWR", "ENV-L", "ENV-S", "ENV-M", "ENV-C", "ENV-F", "ENV-P"]
    reg_links = "".join(
        f'<a href="register.html?g={code}" data-nav><b>{code}</b><span>{counts.get(code, 0)} 条 · 待确认 / 待补充</span></a>'
        for code in env_groups
    )
    ctx_toc = "".join(
        f'<a href="#{attr(s["id"])}"><span>{attr(s["num"])} {html.escape(s["title"])}</span><span>{s["subs"]}</span></a>'
        for s in section_meta
    )
    mini_parts = []
    for section in chap.get("sections", []):
        mini_parts.append(
            f'<a href="#{attr(section.get("id"))}"><small>{attr(section.get("num"))}</small>'
            f'<span>{html.escape(re.split(r"[（(]", section.get("title", ""))[0])}</span></a>'
        )
        for block in section.get("blocks", []):
            if block.get("t") == "h4":
                mini_parts.append(
                    f'<a class="sub" href="#{attr(block.get("id"))}"><small></small>'
                    f'<span>{html.escape(block.get("title", ""))}</span></a>'
                )
    mini_toc = "".join(mini_parts)
    charter_sections = sum(len(s.get("blocks", [])) for s in chap.get("sections", []))
    total_subs = sum(m["subs"] for m in section_meta)

    template = open(TEMPLATE, encoding="utf-8").read()
    out = (
        template.replace("<!--TOC-->", "\n".join(toc))
        .replace("<!--MINITOC-->", mini_toc)
        .replace("<!--ARTICLE-->", "\n".join(article))
        .replace("<!--CTX-TOC-->", ctx_toc)
        .replace("<!--CTX-DECISIONS-->", dec_links)
        .replace("<!--CTX-RISKS-->", risk_links)
        .replace("<!--CTX-REGISTER-->", reg_links)
        .replace("<!--META-SUBS-->", str(total_subs))
        .replace("<!--META-BLOCKS-->", str(charter_sections))
        .replace("<!--META-ITEMS-->", str(len(ch_items)))
        .replace("<!--META-P0-->", str(len(ch_p0)))
        .replace("<!--META-RISKS-->", str(len(related_risks)))
        .replace("<!--META-MIN-->", "12")
    )
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(out)
    print(f"chapter.html {len(out.encode('utf-8'))} B · 节 {len(section_meta)} · 小节 {total_subs} · 登记 {len(ch_items)} / P0 {len(ch_p0)} · 风险 {len(related_risks)}")


if __name__ == "__main__":
    main()
