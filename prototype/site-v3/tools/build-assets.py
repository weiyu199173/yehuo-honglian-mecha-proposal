#!/usr/bin/env python3
"""按页拆分 CSS / JS，生成 assets/b/<page>.{css,js}。

来源：assets/site.css、assets/site.js（保持可读源码，不手改产物）。
用法：python3 tools/build-assets.py
"""

from __future__ import annotations

import gzip
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, ".."))
SRC_CSS = os.path.join(BASE, "assets", "site.css")
SRC_JS = os.path.join(BASE, "assets", "site.js")
OUT = os.path.join(BASE, "assets", "b")

PAGES = ["home", "chapter", "register", "decisions", "about", "volume", "search", "error"]


# ---------------- CSS ----------------

def split_blocks(css):
    """把 CSS 拆成 (media, selector, body) 或 ('@keyframes', name, body)。"""
    out = []
    i, n = 0, len(css)
    while i < n:
        brace = css.find("{", i)
        if brace < 0:
            break
        selector = css[i:brace].strip()
        # 跳过注释后的选择器
        selector = re.sub(r"/\*.*?\*/", "", selector, flags=re.S).strip()
        depth, j = 1, brace + 1
        while j < n and depth:
            if css[j] == "{":
                depth += 1
            elif css[j] == "}":
                depth -= 1
            j += 1
        body = css[brace + 1:j - 1]
        if selector.startswith("@media"):
            inner = split_blocks(body)
            for _m, sel, b in inner:
                out.append((selector, sel, b))
        elif selector.startswith("@keyframes") or selector.startswith("@supports"):
            out.append(("@raw", selector, body))
        elif selector:
            out.append(("", selector, body))
        i = j
    return out


SCOPE = [
    (r'data-page="home"', "home"),
    (r'data-page="chapter"', "chapter"),
    (r'data-page="register"', "register"),
    (r'data-page="decisions"', "decisions"),
    (r'data-page="about"', "about"),
    (r"dialog|\.sheet|\.scrim", "overlay"),
    (r"\.palette|\.pal-", "palette"),
    (r"\.drawer", "drawer"),
    (r"\.reg|\.console|\.toolbar|\.field|\.pager|\.group-|\.result-", "register"),
    (r"\.dec|\.risk|\.ledger-view|\.chips|\.detail-|\.kpi|\.view-tabs", "decisions"),
    (r"\.about-|\.kv|\.timeline|\.doc-|\.switch|\.source-", "about"),
    (r"\.chapter|\.ch-|\.toc|\.article|\.callout|\.figure|\.table-|\.data\b|\.ctx-|\.tbd-|\.review|\.crumbs|\.mini-toc|\.sec-|\.h4-|\.cite|\.todo|\.rd-grid|\.steps|\.step|\.chart-slot", "chapter"),
    (r"\.hero|\.spec|\.numbers|\.index-|\.vol-|\.volume|\.strip|\.shots|\.shot-|\.home-", "home"),
    (r"\.search-|\.hit-", "search"),
]


def classify(selector):
    for pattern, name in SCOPE:
        if re.search(pattern, selector):
            return name
    return "base"


def build_css():
    css = open(SRC_CSS, encoding="utf-8").read()
    blocks = split_blocks(css)
    buckets = {name: [] for name in ["base"] + PAGES + ["overlay", "drawer", "palette", "chapter", "home", "register", "decisions", "about", "search"]}
    raw = []
    for media, selector, body in blocks:
        if media == "@raw":
            raw.append((selector, body))
            continue
        key = classify(selector)
        buckets.setdefault(key, []).append((media, selector, body))

    def emit(keys):
        plain, medias, order = [], {}, []
        for key in keys:
            for media, selector, body in buckets.get(key, []):
                if not media:
                    plain.append(f"{selector}{{{body}}}")
                else:
                    if media not in medias:
                        medias[media] = []
                        order.append(media)
                    medias[media].append(f"{selector}{{{body}}}")
        out = ["/* 构建产物：tools/build-assets.py */"]
        out += plain
        for media in order:
            out.append(f"{media}{{{''.join(medias[media])}}}")
        for selector, body in raw:
            out.append(f"{selector}{{{body}}}")
        text = "\n".join(out)
        text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
        text = re.sub(r"\s+", " ", text)
        text = re.sub(r"\s*([{}:;>])\s*", r"\1", text)
        return text.strip() + "\n"

    page_keys = {
        "home": ["base", "home"],
        "chapter": ["base", "chapter"],
        "register": ["base", "register", "drawer"],
        "decisions": ["base", "decisions", "drawer"],
        "about": ["base", "about"],
        "volume": ["base", "home", "chapter"],
        "search": ["base", "search"],
        "error": ["base"],
    }
    os.makedirs(OUT, exist_ok=True)
    for page, keys in page_keys.items():
        text = emit(keys)
        path = os.path.join(OUT, f"{page}.css")
        open(path, "w", encoding="utf-8").write(text)
        print(f"{page + '.css':<14}{len(text.encode()):>7} B  gz {len(gzip.compress(text.encode(), 9)):>6}")

    # 目录 / 命令面板的样式也按需加载：首次打开时才请求 palette.css。
    palette = emit(["overlay", "palette"])
    path = os.path.join(OUT, "palette.css")
    open(path, "w", encoding="utf-8").write(palette)
    print(f"{'palette.css':<14}{len(palette.encode()):>7} B  gz {len(gzip.compress(palette.encode(), 9)):>6}")


# ---------------- JS ----------------

def split_js(js):
    parts = re.split(r"(/\* -+ [^*]+ -+ \*/)", js)
    chunks = [("prologue", parts[0])]
    for i in range(1, len(parts), 2):
        title = re.sub(r"/\* -+ | -+ \*/", "", parts[i]).strip()
        chunks.append((title, parts[i] + parts[i + 1]))
    return chunks


SECTION_MAP = {
    "toast / copy": "core",
    "加载器": "home",
    "进场 / 光标 / 滚动": "core",
    "转场": "core",
    "移动菜单 + 命令面板": "palette",
    "目录 / 索引按需加载": "core",
    "启动": "core",
    "首页镜头": "home",
    "卷册索引悬停": "home",
    "章页": "chapter",
    "登记控制台": "register",
    "决策 / 风险": "decisions",
    "关于页": "about",
}

STUBS = (
    "  function initLoader(){}\n"
    "  function initShots(){}\n"
    "  function initVolumeIndex(){}\n"
    "  function initChapter(){}\n"
    "  function initRegister(){}\n"
    "  function initDecisions(){}\n"
    "  function initAbout(){}\n"
)


def build_js():
    js = open(SRC_JS, encoding="utf-8").read()
    chunks = split_js(js)
    prologue = chunks[0][1]
    core, boot, extra = [], "", {k: [] for k in PAGES + ["palette"]}
    for title, text in chunks[1:]:
        key = SECTION_MAP.get(title, "core")
        if title == "启动":
            boot = text
        elif key == "core":
            core.append(text)
        else:
            extra[key].append(text)
    bundles = {
        "home": ["home"],
        "chapter": ["chapter"],
        "register": ["register"],
        "decisions": ["decisions"],
        "about": ["about"],
        "volume": [],
        "search": [],
        "error": [],
    }
    for page, keys in bundles.items():
        body = prologue + "".join(core) + STUBS + "".join("".join(extra[k]) for k in keys) + boot
        path = os.path.join(OUT, f"{page}.js")
        body = re.sub(r"/\*.*?\*/", "", body, flags=re.S)
        open(path, "w", encoding="utf-8").write(body)
        print(f"{page + '.js':<14}{len(body.encode()):>7} B  gz {len(gzip.compress(body.encode(), 9)):>6}")

    # 目录 / 命令面板单独成包，首次打开时才请求。
    palette = prologue + "".join(extra["palette"]) + "\n})();\n"
    palette = re.sub(r"/\*.*?\*/", "", palette, flags=re.S)
    path = os.path.join(OUT, "palette.js")
    open(path, "w", encoding="utf-8").write(palette)
    print(f"{'palette.js':<14}{len(palette.encode()):>7} B  gz {len(gzip.compress(palette.encode(), 9)):>6}")


if __name__ == "__main__":
    build_css()
    print()
    build_js()
