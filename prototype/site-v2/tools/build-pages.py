#!/usr/bin/env python3
"""生成卷页、404、搜索页与搜索分片。只读 src 下的 YAML，写 prototype/site-v2。"""

from __future__ import annotations

import glob
import html
import json
import os
import re

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, ".."))
ROOT = os.path.abspath(os.path.join(BASE, "..", ".."))
SRC = os.path.join(ROOT, "src")

SAMPLES = {1: "chapter-01.html", 3: "chapter-03.html", 6: "chapter-06.html"}
VOL_OF = {1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3}
VOLUMES = [
    ("01", "立题与需求", "THESIS &amp; REQUIREMENTS", [1, 2], "路线、形态与需求如何收敛；所有后续指标的出处。"),
    ("02", "分系统", "SUBSYSTEMS", [3, 4, 5, 6], "动力、头盔、DBD、短时飞行：四条最硬的技术主线。"),
    ("03", "总体与流程", "ARCHITECTURE &amp; PROCESS", [7, 8], "平台形态、总体架构与研发阶段的准出条件。"),
    ("04", "附录与规范", "APPENDIX", [], "术语、来源、VI、迭代记录与审查；查阅型，不进入通读进度。"),
]
APPENDIX = [("A", "术语"), ("B", "资料来源"), ("C", "迭代"), ("D", "版本记录"), ("E", "VI 规范"), ("G", "审查")]

ATTR = 'viewBox="0 0 40 40" aria-hidden="true"><use href="#mark"/></svg>'
SYMBOL = """<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="mark" viewBox="0 0 40 40">
<g fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="20" cy="20" r="17" stroke-dasharray="1 4" opacity=".55"/>
<path d="M20 20 C 13.5 14.6, 13.5 7.6, 20 2.6 C 26.5 7.6, 26.5 14.6, 20 20"/>
<path d="M20 20 C 25.4 13.5, 32.4 13.5, 37.4 20 C 32.4 26.5, 25.4 26.5, 20 20"/>
<path d="M20 20 C 26.5 25.4, 26.5 32.4, 20 37.4 C 13.5 32.4, 13.5 25.4, 20 20"/>
<path d="M20 20 C 14.6 26.5, 7.6 26.5, 2.6 20 C 7.6 13.5, 14.6 13.5, 20 20"/></g>
<circle cx="20" cy="20" r="2.2" fill="currentColor"/></symbol></svg>"""


def load(path):
    with open(path, encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def esc(value):
    return html.escape(str(value or ""), quote=True)


def chapter_num(value):
    m = re.match(r"^(\d+)", str(value or "").strip())
    return int(m.group(1)) if m else 0


def shell(page, title, desc, css, js, body, active="", extra_script=""):
    return f"""<!doctype html>
<html lang="zh-CN" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#07080a">
<meta name="color-scheme" content="dark">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{css}">
<script>document.documentElement.classList.replace('no-js','js');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){{document.documentElement.classList.add('reduce-motion')}}</script>
</head>
<body data-page="{page}">
<a class="skip" href="#main">跳到正文</a>
{SYMBOL}
<div class="cursor-ring" id="cursor-ring" aria-hidden="true"><span class="cursor-label" id="cursor-label"></span></div>
<div class="cursor-dot" id="cursor-dot" aria-hidden="true"></div>
<div class="read-bar" id="read-bar" aria-hidden="true"></div>
<header class="topbar">
  <a class="brand" href="index.html" data-nav aria-label="业火红莲 · 返回首页"><svg {ATTR}<span class="brand-txt"><b>业火红莲</b><em>YEHOU HONGLIAN · V2.2</em></span></a>
  <nav class="topnav" aria-label="主导航">
    <a href="index.html" data-nav{' aria-current="page"' if active == 'home' else ''}>首页</a>
    <a href="chapter-03.html" data-nav{' aria-current="page"' if active == 'chapter' else ''}>章页</a>
    <a href="register.html" data-nav{' aria-current="page"' if active == 'register' else ''}>登记项</a>
    <a href="decisions.html" data-nav{' aria-current="page"' if active == 'decisions' else ''}>决策 / 风险</a>
    <a href="about.html" data-nav{' aria-current="page"' if active == 'about' else ''}>关于</a>
  </nav>
  <div class="top-actions">
    <button class="cmd-btn" type="button" data-cmd aria-label="打开快速索引，快捷键 Ctrl 或 Command 加 K">索引 <span class="kbd">⌘K</span></button>
    <div class="progress-ring" role="progressbar" aria-label="阅读进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="ring">
      <svg viewBox="0 0 38 38" aria-hidden="true"><circle id="ring-fill" cx="19" cy="19" r="17.5"/></svg><span id="ring-pct">0%</span>
    </div>
    <button class="icon-btn menu-btn" type="button" data-menu aria-haspopup="dialog" aria-label="打开目录">≡</button>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
  <div class="foot-mark"><svg {ATTR}<div><b>业火红莲 · 决胜未来</b>内部评审稿 / 未发布 / 2026-12</div></div>
  <nav class="foot-nav" aria-label="页脚导航">
    <a href="index.html" data-nav>首页</a><a href="chapter-03.html" data-nav>第 3 章</a><a href="register.html" data-nav>登记项</a>
    <a href="decisions.html" data-nav>决策 / 风险</a><a href="about.html" data-nav>关于</a>
  </nav>
  <p class="foot-note">卷页 / 404 / 搜索分片 · 0 外部请求<br>内容取自 src 下的 YAML</p>
</footer>
<nav class="tabbar" aria-label="移动端导航">
  <a href="index.html" data-nav><svg class="ic" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h10M7 2v10" stroke="currentColor" fill="none"/></svg>首页</a>
  <a href="chapter-03.html" data-nav><svg class="ic" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2h8v10H3z M3 6h8" stroke="currentColor" fill="none"/></svg>章页</a>
  <a href="register.html" data-nav><svg class="ic" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 3h10M2 7h10M2 11h6" stroke="currentColor" fill="none"/></svg>登记</a>
  <a href="decisions.html" data-nav><svg class="ic" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2v10M11 2v10M3 7h8" stroke="currentColor" fill="none"/></svg>决策</a>
</nav>
<div class="curtain" id="wipe" aria-hidden="true"><div class="curtain-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><use href="#mark"/></svg><span>业火红莲 / LOADING</span></div></div>
<script src="{js}"></script>
{extra_script}
</body>
</html>
"""


def main():
    chapters = {}
    for num in range(1, 9):
        data = load(os.path.join(SRC, "content", "chapters", f"ch{num}.yaml"))
        chapters[num] = data
    register = [load(p) for p in glob.glob(os.path.join(SRC, "register", "*", "*.yaml"))]
    decisions = load(os.path.join(SRC, "content", "decisions.yaml")) or []
    risks = load(os.path.join(SRC, "content", "risks.yaml")) or []

    reg_by_ch = {n: [r for r in register if chapter_num(r.get("chapter")) == n] for n in range(1, 9)}
    reg_by_vol = {v: [] for v in range(1, 5)}
    for n, rows in reg_by_ch.items():
        reg_by_vol[VOL_OF.get(n, 4)].extend(rows)

    # ---------- 卷页 ----------
    for idx, (num2, title, en, chs, note) in enumerate(VOLUMES, start=1):
        items = []
        for n in chs:
            data = chapters[n]
            secs = len([s for s in data.get("sections", []) if s.get("num")])
            items_n = len(reg_by_ch[n])
            p0 = len([r for r in reg_by_ch[n] if r.get("prio") == "P0"])
            sample = SAMPLES.get(n)
            href = sample or f"volume-{idx:02d}.html#ch-{n}"
            state = "<b>样张 →</b>" if sample else "待接入"
            items.append(
                f'<a class="vol-item{" is-off" if not sample else ""}" href="{href}" data-nav>'
                f'<span class="vi-num">{n:02d}</span>'
                f'<div><h2>{esc(data.get("title"))}</h2><p>{secs} 节 · {items_n} 条登记 · {p0} P0</p></div>'
                f'<span class="vi-state">{state}</span></a>'
            )
        if not chs:
            for code, name in APPENDIX:
                items.append(
                    f'<a class="vol-item" href="about.html" data-nav><span class="vi-num">{code}</span>'
                    f'<div><h2>{name}</h2><p>附录 · 查阅型</p></div><span class="vi-state">关于页 →</span></a>'
                )
        sections = sum(len([s for s in chapters[n].get("sections", []) if s.get("num")]) for n in chs)
        items_n = len(reg_by_vol[idx])
        body = f"""<section class="section">
  <div class="shell">
    <nav class="crumbs" aria-label="面包屑"><a href="index.html" data-nav>首页</a><span>/</span><span aria-current="page">卷 {num2}</span></nav>
    <div class="chapter-head">
      <div>
        <p class="kicker">卷 / VOLUME {num2}</p>
        <h1>{title}</h1>
        <p class="ch-meta"><span>{num2}</span><span>{len(chs) or "A–G"} 章</span><span>{sections} 节</span><span>{items_n} 条登记</span><span>路线 C</span></p>
        <p class="vol-intro">{note}</p>
      </div>
      <span class="ch-num" aria-hidden="true">{num2}</span>
    </div>
    <div class="vol-list">
      {''.join(items)}
    </div>
    <p class="annot" style="margin-top:28px"><a href="search.html" data-nav style="color:#ff8b84">在全文搜索中查找本卷 →</a></p>
  </div>
</section>"""
        prev_link = f'<a href="volume-{idx - 1:02d}.html" data-nav>← 卷 {idx - 1:02d}</a>' if idx > 1 else '<a href="index.html" data-nav>← 首页索引</a>'
        next_link = f'<a href="volume-{idx + 1:02d}.html" data-nav>卷 {idx + 1:02d} →</a>' if idx < 4 else '<a href="about.html" data-nav>关于页 →</a>'
        body += f'<div class="shell" style="display:flex;justify-content:space-between;margin-top:34px">{prev_link}{next_link}</div>'
        out = shell(
            "volume", f"卷 {num2} {title} · 业火红莲方案册", f"卷 {num2} {title}：章节索引、登记计数与样张入口。",
            "assets/b/volume.css", "assets/b/volume.js", body, "home"
        )
        open(os.path.join(BASE, f"volume-{idx:02d}.html"), "w", encoding="utf-8").write(out)
        print(f"volume-{idx:02d}.html {len(out.encode())} B")

    # ---------- 404 ----------
    body = """<section class="section">
  <div class="shell">
    <p class="kicker">错误 / NOT FOUND</p>
    <p class="err-code">404</p>
    <h1 class="display" style="margin-top:8px">这个编号<span class="thin">不在册。</span></h1>
    <p class="vol-intro">地址可能来自旧版草稿，或该章节尚未接入。索引里只有 4 卷 / 8 章，登记项 418 条。</p>
    <div class="err-actions">
      <a class="btn is-primary" href="index.html" data-nav>回到首页</a>
      <a class="btn is-ghost" href="search.html" data-nav>全文搜索</a>
      <a class="btn is-ghost" href="register.html" data-nav>登记控制台</a>
    </div>
  </div>
</section>"""
    out = shell("error", "页面不存在 · 业火红莲方案册", "404：该编号不在册。", "assets/b/error.css", "assets/b/error.js", body)
    open(os.path.join(BASE, "404.html"), "w", encoding="utf-8").write(out)
    print(f"404.html {len(out.encode())} B")

    # ---------- 搜索分片 ----------
    os.makedirs(os.path.join(BASE, "search"), exist_ok=True)
    shards = {1: [], 2: [], 3: [], 4: []}
    for n, data in chapters.items():
        shard = VOL_OF.get(n, 4)
        sample = SAMPLES.get(n)
        href = sample or f"volume-{VOL_OF.get(n, 4):02d}.html#ch-{n}"
        shards[shard].append({"t": f"{n} {data.get('title')}", "k": "章节", "h": href, "m": f"{len([s for s in data.get('sections', []) if s.get('num')])} 节"})
        for s in data.get("sections", []):
            if not s.get("num"):
                continue
            shards[shard].append({"t": s.get("title"), "k": "小节", "h": href + "#" + str(s.get("id")), "m": str(s.get("num"))})
    for d in decisions:
        shards[4].append({"t": d.get("title"), "k": "决策", "h": f"decisions.html#decisions-{d.get('id')}", "m": f"{d.get('id')} · {d.get('status')}"})
    for r in risks:
        shards[4].append({"t": r.get("desc"), "k": "风险", "h": f"decisions.html#risk-{str(r.get('id')).lower()}", "m": str(r.get("id"))})
    for row in register:
        shards[VOL_OF.get(chapter_num(row.get("chapter")), 4)].append(
            {"t": row.get("text"), "k": "登记", "h": f"register.html?q={row.get('id')}", "m": row.get("id")}
        )
    manifest = {"generated": "2026-12-15", "shards": []}
    for i, (num2, title, _en, _chs, _note) in enumerate(VOLUMES, start=1):
        payload = {"id": f"v{i}", "items": shards[i]}
        path = os.path.join(BASE, "search", f"v{i}.json")
        open(path, "w", encoding="utf-8").write(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
        manifest["shards"].append({"id": f"v{i}", "label": f"卷 {num2} {title}", "url": f"search/v{i}.json", "count": len(shards[i])})
        print(f"search/v{i}.json {os.path.getsize(path)} B · {len(shards[i])} 条")
    open(os.path.join(BASE, "search", "manifest.json"), "w", encoding="utf-8").write(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
    )

    # ---------- 搜索页 ----------
    body = """<section class="section">
  <div class="shell">
    <p class="kicker">全文检索 / SEARCH</p>
    <h1 class="display">搜编号，<span class="thin">也搜一句话。</span></h1>
    <p class="vol-intro">索引按 4 卷分片；输入至少 2 个字符后才请求分片，首屏不加载检索数据。当前收录章节、小节、决策、风险与登记项。</p>
    <form class="search-form" role="search" onsubmit="return false">
      <label class="sr-only" for="q">搜索</label>
      <input id="q" type="search" name="q" placeholder="例如：热管理、TBD-PWR-01、D-02" autocomplete="off">
      <button class="btn is-primary" type="submit">搜索</button>
    </form>
    <p class="search-state" id="search-state" role="status" aria-live="polite">待输入 · 0 个分片载入</p>
    <div class="search-hits" id="search-hits"></div>
    <p class="search-hint">分片清单：search/manifest.json；每卷一个 JSON。仅同源请求，0 外链；无结果时不会回退到伪造数据。</p>
  </div>
</section>"""
    out = shell(
        "search", "全文检索 · 业火红莲方案册", "按卷分片的全文检索；首屏不加载索引数据。",
        "assets/b/search.css", "assets/b/search.js", body,
        extra_script='<script src="assets/search-page.js"></script>'
    )
    open(os.path.join(BASE, "search.html"), "w", encoding="utf-8").write(out)
    print(f"search.html {len(out.encode())} B")


if __name__ == "__main__":
    main()
