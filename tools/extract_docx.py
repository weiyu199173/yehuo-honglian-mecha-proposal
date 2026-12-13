# -*- coding: utf-8 -*-
"""把原稿 docx 解析为段落 JSON（style + text），用于重新导入或核对。

用法：python3 tools/extract_docx.py <输入.docx> <输出.json>
说明：方案册正文已迁移为 src/content/chapters/*.yaml，日常维护不再需要本脚本；
仅在需要从新版原稿重新导入内容时使用。导入后需人工把段落归入相应章节块。
"""
import json
import sys

from docx import Document


def main(src, dst):
    doc = Document(src)
    out = []
    for p in doc.paragraphs:
        text = p.text.strip()
        if not text:
            continue
        style = p.style.name if p.style is not None else 'Normal'
        out.append({'style': style, 'text': text})
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('段落数：%d → %s' % (len(out), dst))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
