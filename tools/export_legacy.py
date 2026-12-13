# -*- coding: utf-8 -*-
"""一次性迁移工具：从旧版生成管线导出结构化数据（章节块 / 登记表 / 风险 / 术语 / 链接 / 迭代 / 需求域）。

用法：python3 tools/export_legacy.py <旧管线目录> <输出 src 目录>
导出后即可删除旧管线，改用 src/build.py。
"""
import sys, os, re, json, html
from html.parser import HTMLParser
import yaml

sys.path.insert(0, sys.argv[1])
OUT = sys.argv[2]

import content as C
import chapters as CH
import backmatter as BM


# ---------------------------------------------------------------- HTML → 块
class Node:
    def __init__(self, tag, attrs):
        self.tag, self.attrs, self.kids = tag, dict(attrs), []

    def cls(self):
        return self.attrs.get('class', '')

    def inner(self):
        return ''.join(k.raw() if isinstance(k, Node) else k for k in self.kids)

    def raw(self):
        if self.tag == '#text':
            return self.data
        a = ''.join(' %s="%s"' % (k, html.escape(v, quote=True)) for k, v in self.attrs.items())
        if self.tag in ('br', 'img', 'hr', 'col', 'input'):
            return '<%s%s/>' % (self.tag, a)
        return '<%s%s>%s</%s>' % (self.tag, a, self.inner(), self.tag)


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.root = Node('#root', {})
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs)
        self.stack[-1].kids.append(n)
        if tag not in ('br', 'img', 'hr', 'col', 'input', 'meta', 'link'):
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].kids.append(Node(tag, attrs))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].kids.append(data)

    def handle_comment(self, data):
        self.stack[-1].kids.append('<!--%s-->' % data)

    def handle_entityref(self, name):
        self.stack[-1].kids.append('&%s;' % name)

    def handle_charref(self, name):
        self.stack[-1].kids.append('&#%s;' % name)


def parse(s):
    t = Tree()
    t.feed(s)
    return t.root


def text_of(node):
    return re.sub(r'<[^>]+>', '', node.inner()).strip()


def table_block(node):
    tbl = node
    if node.tag == 'div':
        tbl = next(k for k in node.kids if isinstance(k, Node) and k.tag == 'table')
    widths = [c.attrs.get('style', '').replace('width:', '') for c in tbl.kids
              if isinstance(c, Node) and c.tag == 'colgroup' for c in c.kids
              if isinstance(c, Node) and c.tag == 'col']
    thead = next((k for k in tbl.kids if isinstance(k, Node) and k.tag == 'thead'), None)
    tbody = next((k for k in tbl.kids if isinstance(k, Node) and k.tag == 'tbody'), None)
    headers = [text_of(c) for c in thead.kids[0].kids if isinstance(c, Node)] if thead else []
    rows = [[c.inner().strip() for c in tr.kids if isinstance(c, Node)]
            for tr in (tbody.kids if tbody else []) if isinstance(tr, Node)]
    return {'t': 'table', 'cls': tbl.cls(), 'widths': widths, 'headers': headers, 'rows': rows}


def node_to_block(n):
    cls, tag = n.cls(), n.tag
    if tag == 'p':
        if 'tbdnote' in cls:
            return None
        b = {'t': 'p', 'text': n.inner().strip()}
        if cls:
            b['cls'] = cls
        return b
    if tag == 'ul':
        return {'t': 'ul', 'items': [li.inner().strip() for li in n.kids if isinstance(li, Node)]}
    if tag == 'ol':
        if 'steps' in cls:
            items = []
            for li in n.kids:
                if not isinstance(li, Node):
                    continue
                no = text_of(li.kids[0]) if li.kids and isinstance(li.kids[0], Node) else ''
                txt, tbd = '', ''
                for k in li.kids:
                    if not isinstance(k, Node):
                        continue
                    if 'stxt' in k.cls():
                        txt = k.inner().strip()
                    elif 'todolink' in k.cls():
                        tbd = text_of(k)
                items.append({'no': no, 'text': txt, 'tbd': tbd})
            return {'t': 'steps', 'items': items}
        items = []
        for li in n.kids:
            if not isinstance(li, Node):
                continue
            body = ''.join(k.raw() if isinstance(k, Node) else k for k in li.kids
                           if not (isinstance(k, Node) and 'cnum' in k.cls()))
            items.append(body.strip())
        return {'t': 'ol', 'cls': cls, 'items': items}
    if tag == 'div' and 'callout' in cls:
        kind = next((k for k in cls.split() if k in ('idea', 'concl', 'note')), 'note')
        p = next((k for k in n.kids if isinstance(k, Node) and k.tag == 'p'), None)
        return {'t': 'callout', 'kind': kind, 'text': p.inner().strip() if p else n.inner().strip()}
    if tag == 'div' and 'table-wrap' in cls:
        return table_block(n)
    if tag == 'figure' and 'diagram' in cls:
        pre = next((k for k in n.kids if isinstance(k, Node) and k.tag == 'pre'), None)
        cap = next((k for k in n.kids if isinstance(k, Node) and k.tag == 'figcaption'), None)
        return {'t': 'mermaid', 'code': (pre.inner() if pre else '').strip(),
                'caption': text_of(cap) if cap else ''}
    if tag == 'figure' and 'chart-figure' in cls:
        cap = next((k for k in n.kids if isinstance(k, Node) and k.tag == 'figcaption'), None)
        div = next((k for k in n.kids if isinstance(k, Node) and k.tag == 'div'), None)
        return {'t': 'chart', 'id': div.attrs.get('id', '') if div else '',
                'cls': div.cls() if div else '', 'caption': text_of(cap) if cap else ''}
    if tag == 'h4':
        num = next((text_of(k) for k in n.kids if isinstance(k, Node) and 'hnum' in k.cls()), '')
        title = ''.join(k.raw() if isinstance(k, Node) else k for k in n.kids
                        if not (isinstance(k, Node) and 'hnum' in k.cls())).strip()
        return {'t': 'h4', 'id': n.attrs.get('id', ''), 'num': num, 'title': title, 'cls': cls}
    return {'t': 'raw', 'html': n.raw()}


def chapter_to_data(html_str, cid):
    root = parse(html_str)
    sec = next(k for k in root.kids if isinstance(k, Node) and k.tag == 'section')
    h2 = next(k for k in sec.kids if isinstance(k, Node) and k.tag == 'h2')
    num = next((text_of(k) for k in h2.kids if isinstance(k, Node) and 'hnum' in k.cls()), '')
    badge = next((k for k in h2.kids if isinstance(k, Node) and 'badge' in k.cls()), None)
    ht = next((k for k in h2.kids if isinstance(k, Node) and 'htitle' in k.cls()), None)
    title = text_of(ht) if ht is not None else ''.join(
        k.raw() if isinstance(k, Node) else k for k in h2.kids
        if not (isinstance(k, Node) and ('hnum' in k.cls() or 'badge' in k.cls() or 'htitle' in k.cls()))).strip()
    data = {'id': cid, 'num': num, 'title': title, 'sections': []}
    if badge is not None:
        data['badge'] = {'text': text_of(badge), 'cls': badge.cls()}
    cur = {'id': cid + '-pre', 'blocks': []}
    data['sections'].append(cur)
    for k in sec.kids:
        if not isinstance(k, Node) or k.tag == 'h2':
            continue
        if k.tag == 'h3':
            n3 = next((text_of(x) for x in k.kids if isinstance(x, Node) and 'hnum' in x.cls()), '')
            b3 = next((x for x in k.kids if isinstance(x, Node) and 'badge' in x.cls()), None)
            t3 = ''.join(x.raw() if isinstance(x, Node) else x for x in k.kids
                         if not (isinstance(x, Node) and ('hnum' in x.cls() or 'badge' in x.cls()))).strip()
            cur = {'id': k.attrs.get('id', ''), 'num': n3, 'title': t3, 'blocks': []}
            if b3 is not None:
                cur['badge'] = {'text': text_of(b3), 'cls': b3.cls()}
            data['sections'].append(cur)
            continue
        raw = k.raw()
        m = re.match(r'<!--TBDNOTE:([A-Z0-9\-]+)-->', raw.strip())
        if m:
            cur['blocks'].append({'t': 'tbdnote', 'group': m.group(1)})
            continue
        if raw.strip() == '<!--OVERVIEW-->':
            cur['blocks'].append({'t': 'overview'})
            continue
        b = node_to_block(k)
        if b:
            cur['blocks'].append(b)
    data['sections'] = [s for s in data['sections'] if s['blocks'] or s.get('title')]
    return data


def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        yaml.safe_dump(obj, f, allow_unicode=True, sort_keys=False, default_flow_style=False, width=100)


def main():
    prose = [('ch1', CH.ch1()), ('ch2', CH.ch2()), ('ch3', CH.ch3()), ('ch4', CH.ch4()),
             ('ch5', CH.ch5()), ('ch6', CH.ch6()), ('ch7', CH.ch7()), ('ch8', CH.ch8()),
             ('appA', CH.appendix_a())]
    for cid, h in prose:
        dump(os.path.join(OUT, 'content', 'chapters', cid + '.yaml'), chapter_to_data(h, cid))

    # 需求域总览数据
    dump(os.path.join(OUT, 'content', 'rd.yaml'),
         [{'code': c, 'name': n, 'range': list(r), 'summary': s, 'prio': p} for c, n, r, s, p in CH.RDS])

    # 登记表：一组一目录，一条一文件
    for e in C.REG:
        path = os.path.join(OUT, 'register', e['group'], e['id'] + '.yaml')
        dump(path, {'id': e['id'], 'group': e['group'], 'chapter': e['chapter'], 'source': e['source'],
                    'text': e['text'], 'kind': e['kind'], 'cat': e['cat'], 'deliver': e['deliver'],
                    'prio': e['prio'], 'status': '待办', 'owner': '', 'due': '', 'note': e['note']})
    dump(os.path.join(OUT, 'content', 'groups.yaml'),
         [{'code': k, 'name': v['name'], 'chapter': v['chapter']} for k, v in C.GROUP_META.items()])
    for i, r in enumerate(CH.RISKS, 1):
        r.setdefault('id', 'R-%02d' % i)
    dump(os.path.join(OUT, 'content', 'risks.yaml'), CH.RISKS)
    dump(os.path.join(OUT, 'content', 'glossary.yaml'),
         [{'term': a, 'desc': b, 'source': c} for a, b, c in BM.GLOSSARY])
    dump(os.path.join(OUT, 'content', 'links.yaml'),
         [{'chapter': c, 'url': u} for c, u in CH.LINKS])
    dump(os.path.join(OUT, 'content', 'iterations.yaml'), [
        {'version': 'v0.1', 'date': '2026-12-12',
         'note': '汇总两套完整流程（人形机器人 20 步、外骨骼机甲 18 步），建立待完善清单框架，所有步骤留空待填；'
                 '后续逐轮补充 2.17–2.24 专题章节。（原稿）', 'sign': '—'},
        {'version': 'v1.0', 'date': '2026-12-13',
         'note': '标准化成册：重组为 10 章 + 附录；待确认/待补充内容统一抽取为第 9 章登记表；原文技术内容、'
                 '原始想法与链接完整保留；新增需求域总览、关键指标表、流程阶段与里程碑（建议）、术语表、'
                 '风险与约束汇总、登记表元数据。', 'sign': '待签署'},
        {'version': 'v1.1', 'date': '2026-12-13',
         'note': '新增视觉识别系统（VI）规范（附录 E）；封面与导航改为深色品牌面；站点图标与标志同步更新。',
         'sign': '待签署'},
        {'version': 'v1.2', 'date': '2026-12-13',
         'note': '工程化：内容与版式分离，章节与登记表改为数据文件（一条一文件），构建脚本可复现；'
                 '新增附录 F P0 评审清单与关键决策点。', 'sign': '待签署'},
    ])
    print('chapters:', len(prose), '| register:', len(C.REG), '| risks:', len(CH.RISKS),
          '| glossary:', len(BM.GLOSSARY), '| links:', len(CH.LINKS))


if __name__ == '__main__':
    main()
