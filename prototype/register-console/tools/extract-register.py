# -*- coding: utf-8 -*-
"""从 src/register/** 与 src/content/{groups,register_meta}.yaml 生成登记控制台静态数据快照。

输出 data/register.js（挂到 window.YHHL_REGISTER），供 prototype/register-console/ 离线直接打开，
避免 fetch 带来的 CORS 与本地服务器依赖。数据只读、不写回 src/。

用法：python3 prototype/register-console/tools/extract-register.py
"""
import glob
import json
import os
import sys

import yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'prototype', 'register-console', 'data', 'register.js')
SNAP_DATE = '2026-12-15'

# 行内字段顺序（与 console.js 的 F 常量一致）
FIELDS = ['id', 'group', 'prio', 'status', 'cat', 'text', 'deliver',
          'source', 'chapter', 'kind', 'owner', 'due', 'note']


def main():
    items = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'src', 'register', '*', '*.yaml'))):
        with open(path, encoding='utf-8') as fh:
            items.append(yaml.safe_load(fh))

    items.sort(key=lambda d: d['id'].upper())

    with open(os.path.join(ROOT, 'src', 'content', 'groups.yaml'), encoding='utf-8') as fh:
        groups = yaml.safe_load(fh)
    with open(os.path.join(ROOT, 'src', 'content', 'register_meta.yaml'), encoding='utf-8') as fh:
        meta = yaml.safe_load(fh)

    used = {d['group'] for d in items}
    ordered = [{'code': g['code'], 'name': g['name'], 'chapter': g['chapter']}
               for g in groups if g['code'] in used]

    payload = {
        'meta': {
            'snapshot': SNAP_DATE,
            'source': 'src/register/**（34 组，一条一文件）',
            'total': len(items),
            'p0': sum(1 for d in items if d['prio'] == 'P0'),
            'groups': len(ordered),
            'prio': meta['prio'],
            'status': meta['status'],
            'cats': meta['cats'],
        },
        'groups': ordered,
        'fields': FIELDS,
        'items': [[str(d.get(k) or '') for k in FIELDS] for d in items],
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write('/* 业火红莲 · 登记项数据快照（只读）。由 tools/extract-register.py 生成，勿手改。\n')
        fh.write('   来源：src/register/**；快照日期 %s；共 %d 条 / P0 %d 条 / %d 组。 */\n'
                 % (SNAP_DATE, len(items), payload['meta']['p0'], len(ordered)))
        fh.write('window.YHHL_REGISTER=' + body + ';\n')

    size = os.path.getsize(OUT)
    print('items=%d p0=%d groups=%d bytes=%d -> %s'
          % (len(items), payload['meta']['p0'], len(ordered), size, OUT))
    return 0


if __name__ == '__main__':
    sys.exit(main())
