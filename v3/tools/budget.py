#!/usr/bin/env python3
"""统计每页首屏 gzip 体积（HTML + 静态 CSS/JS + 首片数据），写 evidence/budget.json。"""

from __future__ import annotations

import glob
import gzip
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, ".."))
LIMIT = 30 * 1024
# 例外：chapter-08 是两批 20 行 P0 评审表单页（8.6 / 8.7），正文本身超 30 KiB，按 40 KiB 记。
# 例外：chapter-02 的 2.19 结构化为 7 个小节、6 张表（现行口径 / 质量 / 敏感性 / 性能 / BA-B），
#       正文本身超 30 KiB，按 32 KiB 记。
EXCEPTIONS = {"chapter-08.html": 40 * 1024, "chapter-02.html": 32 * 1024}
EXTRAS = {"register.html": ["assets/data/reg-1.json"]}


def gz(path):
    return len(gzip.compress(open(path, "rb").read(), 9))


def refs(page):
    text = open(page, encoding="utf-8").read()
    files = []
    for href in re.findall(r'<link[^>]+href="([^"]+)"', text):
        if href.endswith(".css") or href.endswith(".svg"):
            files.append(href)
    files += re.findall(r'<script[^>]+src="([^"]+)"', text)
    files += EXTRAS.get(os.path.basename(page), [])
    return files


def main():
    pages = []
    for page in sorted(glob.glob(os.path.join(BASE, "*.html"))):
        name = os.path.basename(page)
        files = refs(page)
        assets = {f: gz(os.path.join(BASE, f)) for f in files}
        total = gz(page) + sum(assets.values())
        limit = EXCEPTIONS.get(name, LIMIT)
        pages.append({"page": name, "html": gz(page), "assets": assets, "total": total,
                      "limit": limit, "over": max(0, total - limit)})
    out = {"limit": LIMIT, "exceptions": EXCEPTIONS,
           "method": "gzip -9；只计首屏静态引用与登记首片；lazy 的 viewer/搜索分片/其余登记分片不计；"
                     "chapter-08 例外 40 KiB（两批 20 行评审表单页）；chapter-02 例外 32 KiB（2.19 结构化后 7 小节 6 表）", "pages": pages}
    os.makedirs(os.path.join(BASE, "evidence"), exist_ok=True)
    with open(os.path.join(BASE, "evidence", "budget.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    for row in pages:
        flag = "OVER" if row["over"] else "ok"
        print(f'{row["page"]:<18} html {row["html"]:>6}  total {row["total"]:>6}  {flag}')


if __name__ == "__main__":
    main()
