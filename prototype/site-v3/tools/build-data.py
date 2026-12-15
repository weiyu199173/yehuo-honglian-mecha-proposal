#!/usr/bin/env python3
"""从 src/ 的 YAML 生成原型用的静态数据。

只读 src/**，写出 assets/data-core.js 与 assets/data-register.js；
不修改构建产物 index.html，不触碰共享 YAML。
"""

from __future__ import annotations

import glob
import json
import os
import re

import yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "prototype", "site-v3", "assets")

EN = {
    "1": "POSITIONING",
    "2": "REQUIREMENTS",
    "3": "POWER & PROPULSION",
    "4": "HMD & INPUT",
    "5": "DBD & ION WIND",
    "6": "FLIGHT & GRIP",
    "7": "ARCHITECTURE",
    "8": "ROADMAP",
}

VOLUMES = [
    {
        "id": "v1",
        "num": "01",
        "title": "立题与需求",
        "en": "THESIS & REQUIREMENTS",
        "chapters": ["1", "2"],
        "meta": "2 章 · 需求基线",
        "note": "路线、形态与需求如何收敛；所有后续指标的出处。",
    },
    {
        "id": "v2",
        "num": "02",
        "title": "分系统",
        "en": "SUBSYSTEMS",
        "chapters": ["3", "4", "5", "6"],
        "meta": "4 章 · 核心系统",
        "note": "动力、头盔、DBD、短时飞行：四条最硬的技术主线。",
    },
    {
        "id": "v3",
        "num": "03",
        "title": "总体与流程",
        "en": "ARCHITECTURE & PROCESS",
        "chapters": ["7", "8"],
        "meta": "2 章 · 架构与里程碑",
        "note": "平台形态、总体架构与研发阶段的准出条件。",
    },
    {
        "id": "v4",
        "num": "04",
        "title": "附录与规范",
        "en": "APPENDIX",
        "chapters": [],
        "meta": "A–G · 查阅型",
        "note": "术语、来源、VI、迭代记录与审查；不进入通读进度。",
    },
]

TEXT_KEYS = ("text", "title", "question", "impact", "decision", "basis", "desc", "name", "note")


def load_yaml(path):
    with open(path, encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def strip_tags(value) -> str:
    if not isinstance(value, str):
        value = json.dumps(value, ensure_ascii=False)
    return re.sub(r"<[^>]+>", "", value).strip()


def natural_key(item_id: str):
    match = re.match(r"^TBD-([A-Za-z0-9-]+?)-(\d+)$", item_id or "")
    if match:
        return (match.group(1), int(match.group(2)))
    return (item_id or "", 0)


def build_register():
    items = []
    for path in sorted(glob.glob(os.path.join(SRC, "register", "*", "*.yaml"))):
        row = load_yaml(path)
        items.append(
            {
                "id": row.get("id", ""),
                "g": row.get("group", ""),
                "ch": row.get("chapter", ""),
                "text": row.get("text", ""),
                "kind": row.get("kind", ""),
                "cat": row.get("cat", ""),
                "deliver": row.get("deliver", ""),
                "prio": row.get("prio", ""),
                "status": row.get("status", ""),
                "owner": row.get("owner", "") or "",
                "due": row.get("due", "") or "",
                "src": row.get("source", "") or "",
                "note": row.get("note", "") or "",
            }
        )
    items.sort(key=lambda r: natural_key(r["id"]))
    return items


def build_groups(items):
    meta = load_yaml(os.path.join(SRC, "content", "groups.yaml")) or []
    counts = {}
    for row in items:
        counts[row["g"]] = counts.get(row["g"], 0) + 1
    groups = []
    for entry in meta:
        code = entry.get("code", "")
        groups.append(
            {
                "code": code,
                "name": entry.get("name", code),
                "chapter": entry.get("chapter", ""),
                "count": counts.get(code, 0),
            }
        )
    known = {g["code"] for g in groups}
    for code, count in counts.items():
        if code not in known:
            groups.append({"code": code, "name": code, "chapter": "", "count": count})
    groups.sort(key=lambda g: (-g["count"], g["code"]))
    return groups


def chapter_chars(chapter):
    total = 0
    for section in chapter.get("sections", []):
        total += len(strip_tags(section.get("title", "")))
        for block in section.get("blocks", []):
            for key, value in block.items():
                if key in TEXT_KEYS and isinstance(value, str):
                    total += len(strip_tags(value))
            if isinstance(block.get("items"), list):
                total += sum(len(strip_tags(x)) for x in block["items"])
            if isinstance(block.get("rows"), list):
                for row in block["rows"]:
                    total += sum(len(strip_tags(str(cell))) for cell in row)
    return total


def build_chapters():
    chapters = []
    for num in "12345678":
        chap = load_yaml(os.path.join(SRC, "content", "chapters", f"ch{num}.yaml"))
        chars = chapter_chars(chap)
        sections = [
            {"id": s.get("id"), "num": s.get("num"), "title": s.get("title", "")}
            for s in chap.get("sections", [])
        ]
        chapters.append(
            {
                "num": num,
                "id": chap.get("id", f"ch{num}"),
                "title": chap.get("title", ""),
                "en": EN[num],
                "badge": (chap.get("badge") or {}).get("text", ""),
                "sections": sections,
                "chars": chars,
                "minutes": max(3, round(chars / 400)),
                "volume": "v1" if num in "12" else ("v2" if num in "3456" else "v3"),
            }
        )
    return chapters


def build_chapter3():
    chap = load_yaml(os.path.join(SRC, "content", "chapters", "ch3.yaml"))
    out = {
        "num": chap.get("num", "3"),
        "title": chap.get("title", ""),
        "badge": (chap.get("badge") or {}).get("text", ""),
        "sections": [],
    }
    for section in chap.get("sections", []):
        blocks = []
        for block in section.get("blocks", []):
            kind = block.get("t")
            if kind == "h4":
                blocks.append({"t": "h4", "id": block.get("id"), "title": block.get("title", "")})
            elif kind == "p":
                text = re.sub(r'href="#reg-([A-Za-z0-9]+)"', r'href="register.html?g=\1"', block.get("text", ""))
                blocks.append({"t": "p", "text": text})
            elif kind == "callout":
                blocks.append(
                    {"t": "callout", "kind": block.get("kind", "note"), "text": block.get("text", "")}
                )
            elif kind == "ul":
                blocks.append({"t": "ul", "items": block.get("items", [])})
            elif kind == "table":
                blocks.append(
                    {
                        "t": "table",
                        "headers": block.get("headers", []),
                        "widths": block.get("widths", []),
                        "rows": block.get("rows", []),
                    }
                )
            elif kind == "mermaid":
                blocks.append({"t": "figure", "id": "fig-topology"})
            elif kind == "tbdnote":
                blocks.append({"t": "tbdnote", "group": block.get("group", "")})
            else:
                blocks.append({"t": "p", "text": "（该内容块在原型中未渲染：" + str(kind) + "）"})
        out["sections"].append(
            {
                "id": section.get("id"),
                "num": section.get("num"),
                "title": section.get("title", ""),
                "blocks": blocks,
            }
        )
    return out


def build_decisions():
    rows = load_yaml(os.path.join(SRC, "content", "decisions.yaml")) or []
    return [
        {
            "id": r.get("id"),
            "title": r.get("title", ""),
            "chapter": r.get("chapter", ""),
            "question": r.get("question", ""),
            "impact": r.get("impact", ""),
            "blocks": r.get("blocks", ""),
            "status": r.get("status", ""),
            "decision": r.get("decision", ""),
            "date": r.get("date", ""),
            "basis": r.get("basis", ""),
        }
        for r in rows
    ]


def build_risks():
    rows = load_yaml(os.path.join(SRC, "content", "risks.yaml")) or []
    return [
        {
            "id": r.get("id"),
            "desc": r.get("desc", ""),
            "source": r.get("source", ""),
            "chapter": r.get("chapter", ""),
            "group": r.get("group", ""),
        }
        for r in rows
    ]


def build_iterations():
    rows = load_yaml(os.path.join(SRC, "content", "iterations.yaml")) or []
    return [
        {"version": r.get("version", ""), "date": r.get("date", ""), "note": r.get("note", ""), "sign": r.get("sign", "")}
        for r in rows
    ]


def dump_js(filename, payload):
    path = os.path.join(OUT, filename)
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), default=str)
    header = "/* 数据文件：由 tools/build-data.py 从 src 下的 YAML 生成；请勿手改。 */\n"
    prelude = "window.YHHL = window.YHHL || {};\n"
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(header + prelude)
        for key, value in payload.items():
            fh.write(f"YHHL.{key} = {json.dumps(value, ensure_ascii=False, separators=(',', ':'), default=str)};\n")
    return path, len(body.encode("utf-8"))


def main():
    os.makedirs(OUT, exist_ok=True)
    register = build_register()
    groups = build_groups(register)
    chapters = build_chapters()
    decisions = build_decisions()
    risks = build_risks()
    iterations = build_iterations()

    latest = iterations[-1] if iterations else {"version": "v2.1", "date": "2026-12-13"}
    meta = {
        "version": latest.get("version", "v2.1"),
        "date": latest.get("date", "2026-12-13"),
        "counts": {
            "volumes": 4,
            "chapters": len(chapters),
            "sections": sum(len(c["sections"]) for c in chapters),
            "decisions": len(decisions),
            "open": sum(1 for d in decisions if d["status"] == "待决"),
            "risks": len(risks),
            "items": len(register),
            "p0": sum(1 for r in register if r["prio"] == "P0"),
            "groups": sum(1 for g in groups if g["count"]),
            "unassigned": sum(1 for r in register if not r["owner"]),
            "done": 0,
        },
        "generatedFrom": "src/content/*.yaml, src/register/*/*.yaml",
    }

    core = {
        "meta": meta,
        "volumes": VOLUMES,
        "chapters": chapters,
        "groups": groups,
        "iterations": iterations,
    }
    ledger = {"decisions": decisions, "risks": risks}

    # 登记索引按页分片（每片 50 条），首屏只取第 1 片；详情按组懒加载。
    index = []
    details = {}
    for row in register:
        num = str(row.get("chapter", "")).strip().split(".")[0].split(" ")[0]
        index.append({
            "i": row["id"], "g": row["g"], "t": row["text"], "p": row["prio"],
            "s": row["status"], "c": row["cat"], "k": row["kind"], "d": num,
        })
        details.setdefault(row["g"], {})[row["id"]] = {
            "ch": row["ch"], "deliver": row["deliver"], "src": row["src"],
            "note": row["note"], "owner": row["owner"],
        }
    shard_dir = os.path.join(OUT, "data")
    os.makedirs(shard_dir, exist_ok=True)
    size = 50
    shards = 0
    for start in range(0, len(index), size):
        shards += 1
        with open(os.path.join(shard_dir, f"reg-{shards}.json"), "w", encoding="utf-8") as fh:
            fh.write(json.dumps(index[start:start + size], ensure_ascii=False, separators=(",", ":")))
    reg_dir = os.path.join(OUT, "data", "reg")
    os.makedirs(reg_dir, exist_ok=True)
    for code, rows in details.items():
        with open(os.path.join(reg_dir, f"{code}.json"), "w", encoding="utf-8") as fh:
            fh.write(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))

    outputs = [
        dump_js("data-core.js", core),
        dump_js("data-ledger.js", ledger),
        dump_js("data-register.js", {
            "regMeta": {"total": len(index), "size": size, "shards": shards},
            "groups": [{"code": g["code"], "name": g["name"], "count": g["count"]} for g in groups],
            "chapters": [{"num": c["num"], "title": c["title"]} for c in chapters],
        }),
    ]
    for name, size in outputs:
        print(f"{os.path.basename(name):<18}{size:>8} B")
    print(
        "counts: chapters={chapters} sections={sections} decisions={decisions} open={open} "
        "risks={risks} items={items} p0={p0} groups={groups}".format(**meta["counts"])
    )


if __name__ == "__main__":
    main()
