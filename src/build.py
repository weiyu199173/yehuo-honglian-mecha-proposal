#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""业火红莲机甲方案册 —— 构建脚本。

读取 src/content/*.yaml（章节块、风险、术语、链接、迭代、需求域）与 src/register/<组码>/*.yaml
（一条一文件），生成 classic.html（方案册正文）、index.html（跳转到 v3/ 的入口）与 assets/。
增删章节 = 增删 src/content/chapters/*.yaml；
增删登记项 = 增删 src/register/<组码>/ 下的文件；改版式 = 改 src/templates/。

用法：python3 src/build.py
"""
import json
import os, re, json, html, glob
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
TPL = os.path.join(SRC, 'templates')
CHAPTER_ORDER = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8']
CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫'
TITLE = '业火红莲 · 决胜未来 多功能用途可穿戴全封闭式外骨骼机甲 方案册'

import vi as VI


def esc(s):
    return html.escape(str(s), quote=False)


def load(rel):
    with open(os.path.join(SRC, rel), encoding='utf-8') as f:
        return yaml.safe_load(f)


def tpl(name):
    with open(os.path.join(TPL, name), encoding='utf-8') as f:
        return f.read()


# ---------------------------------------------------------------- 数据
REG, GROUPS, RISKS, GLOSSARY, LINKS, ITER, RD, META = [], [], [], [], [], [], [], {}
TOC = []          # (level, id, title)


def load_data():
    global GROUPS, RISKS, GLOSSARY, LINKS, ITER, RD, META
    GROUPS = load('content/groups.yaml')
    RISKS = load('content/risks.yaml')
    GLOSSARY = load('content/glossary.yaml')
    LINKS = load('content/links.yaml')
    ITER = load('content/iterations.yaml')
    RD = load('content/rd.yaml')
    META = load('content/register_meta.yaml')
    for path in sorted(glob.glob(os.path.join(SRC, 'register', '*', '*.yaml'))):
        with open(path, encoding='utf-8') as f:
            REG.append(yaml.safe_load(f))
    REG.sort(key=lambda e: (e['group'], e['id']))


def group_meta(code):
    return next((g for g in GROUPS if g['code'] == code), {'code': code, 'name': code, 'chapter': ''})


def group_items(code):
    return [e for e in REG if e['group'] == code]


def prio_badge(p):
    return '<span class="prio p%s">%s</span>' % (p[1].lower(), p)


# ---------------------------------------------------------------- 基础件
def raw_table(headers, rows, cls='', widths=None):
    colg = ''.join('<col style="width:%s">' % w for w in widths) if widths else ''
    th = ''.join('<th>%s</th>' % h for h in headers)
    trs = ''.join('<tr>%s</tr>' % ''.join('<td>%s</td>' % c for c in r) for r in rows)
    return ('<div class="table-wrap"><table class="%s">%s<thead><tr>%s</tr></thead>'
            '<tbody>%s</tbody></table></div>') % (cls, colg, th, trs)


def h2(num, title, badge=None, bcls='b-verify', cid=''):
    b = '<span class="badge %s">%s</span>' % (bcls, esc(badge)) if badge else ''
    return ('<h2%s><span class="hnum">%s</span><span class="htitle">%s</span>%s</h2>'
            % (' id="%s"' % cid if cid else '', esc(num), esc(title), b))


def h3(num, title, badge=None, bcls='b-verify', sid=''):
    b = '<span class="badge %s">%s</span>' % (bcls, esc(badge)) if badge else ''
    return ('<h3%s><span class="hnum">%s</span>%s%s</h3>'
            % (' id="%s"' % sid if sid else '', esc(num), esc(title), b))


def h4(num, title, cls='', hid=''):
    n = '<span class="hnum">%s</span>' % esc(num) if num else ''
    return '<h4%s%s>%s%s</h4>' % (' id="%s"' % hid if hid else '',
                                  ' class="%s"' % cls if cls else '', n, esc(title))


def tbd_note(code):
    items = group_items(code)
    if not items:
        return ''
    m = group_meta(code)
    return ('<p class="tbdnote">本节待完善项 <strong>%d</strong> 条（<span class="mono">%s</span> … '
            '<span class="mono">%s</span>），已登记于 <a href="#reg-%s">第 9 章登记表 · %s</a>。</p>'
            % (len(items), items[0]['id'], items[-1]['id'], code, esc(m['name'])))


def overview_table():
    rows = []
    for k, r in enumerate(RD):
        num = '2.%d' % (k + 2)
        sid = rd_section_id(r['code'])
        n = len(group_items(r['code']))
        rows.append(['<span class="mono">RD-%s</span>' % r['code'][2:],
                     '<a href="#%s">%s</a>' % (sid, esc(r['name'])),
                     esc(r['summary']),
                     '<a href="#reg-%s">%d 条</a>' % (r['code'], n),
                     prio_badge(r['prio'])])
    return raw_table(['编号', '需求域', '核心诉求（据原稿归纳）', '待完善项', '建议优先级'],
                     rows, cls='overview', widths=['10%', '20%', '52%', '9%', '9%'])


_RD_SID = {}


def rd_section_id(code):
    if not _RD_SID:
        ch2 = load('content/chapters/ch2.yaml')
        for s in ch2['sections']:
            t = s.get('title') or ''
            if t.startswith('RD-'):
                _RD_SID['RD' + t[3:5]] = s.get('id', '')
    return _RD_SID.get(code, '')


# ---------------------------------------------------------------- 块渲染
def render_blocks(blocks):
    out = []
    for b in blocks:
        t = b['t']
        if t == 'p':
            out.append('<p%s>%s</p>' % (' class="%s"' % b['cls'] if b.get('cls') else '', b['text']))
        elif t == 'ul':
            out.append('<ul>%s</ul>' % ''.join('<li>%s</li>' % i for i in b['items']))
        elif t == 'ol':
            if 'circ' in b.get('cls', ''):
                lis = ''.join('<li><span class="cnum">%s</span><span>%s</span></li>'
                              % (CIRCLED[i] if i < len(CIRCLED) else '•', it)
                              for i, it in enumerate(b['items']))
                out.append('<ol class="circ">%s</ol>' % lis)
            else:
                out.append('<ol>%s</ol>' % ''.join('<li>%s</li>' % i for i in b['items']))
        elif t == 'callout':
            tag = {'idea': '原始想法（原稿保留）', 'concl': '结论', 'note': '本章说明'}.get(b['kind'], '说明')
            out.append('<div class="callout %s"><span class="tag">%s</span><p>%s</p></div>'
                       % (b['kind'], tag, b['text']))
        elif t == 'table':
            out.append(raw_table(b['headers'], b['rows'], cls=b.get('cls', ''), widths=b.get('widths')))
        elif t == 'mermaid':
            out.append('<figure class="diagram"><pre class="mermaid">%s</pre>'
                       '<figcaption>%s</figcaption></figure>' % (b['code'], esc(b['caption'])))
        elif t == 'chart':
            out.append('<figure class="chart-figure"><figcaption>%s</figcaption>'
                       '<div id="%s" class="%s"></div></figure>' % (esc(b['caption']), b['id'], b.get('cls', 'chart')))
        elif t == 'steps':
            lis = []
            for it in b['items']:
                link = ''
                tbd = it.get('tbd') or ''
                m = re.search(r'(TBD-[A-Z0-9]+-\d+)', tbd)
                if m:
                    link = '<a class="todolink" href="#%s">%s</a>' % (m.group(1).lower(), esc(tbd))
                elif tbd:
                    link = '<span class="todolink">%s</span>' % esc(tbd)
                lis.append('<li><span class="stepno">%s</span><span class="stxt">%s</span>%s</li>'
                           % (esc(it['no']), it['text'], link))
            out.append('<ol class="steps">%s</ol>' % ''.join(lis))
        elif t == 'h4':
            out.append(h4(b.get('num', ''), b['title'], b.get('cls', ''), b.get('id', '')))
        elif t == 'tbdnote':
            out.append(tbd_note(b['group']))
        elif t == 'overview':
            out.append(overview_table())
        elif t == 'raw':
            out.append(b['html'])
    return '\n'.join(out)


def render_chapter(data):
    o = ['<section class="chapter">']
    bd = data.get('badge') or {}
    o.append(h2(data.get('num', ''), data['title'], bd.get('text'), bd.get('cls', 'b-verify'), data['id']))
    TOC.append((1, data['id'], ('%s %s' % (data.get('num', ''), data['title'])).strip()))
    for s in data['sections']:
        if s.get('title'):
            sb = s.get('badge') or {}
            o.append(h3(s.get('num', ''), s['title'], sb.get('text'), sb.get('cls', 'b-verify'), s.get('id', '')))
            TOC.append((2, s.get('id', ''), ('%s %s' % (s.get('num', ''), s['title'])).strip()))
        body = render_blocks(s['blocks'])
        o.append(body)
        for b in s['blocks']:
            if b['t'] == 'h4' and b.get('id'):
                TOC.append((3, b['id'], ('%s %s' % (b.get('num', ''), b['title'])).strip()))
    o.append('</section>')
    return '\n'.join(o)


# ---------------------------------------------------------------- 第 9 章 登记表
def ch9():
    o = ['<section class="chapter">', h2('9', '待完善事项登记表', '登记表 · 待评审', 'b-reg', 'ch9')]
    TOC.append((1, 'ch9', '9 待完善事项登记表'))
    o.append('<p>本章汇总原稿各章节中的“待确认 / 待补充”内容，以及标准化过程中识别出的缺口'
             '（流程节点待填写位、缺失链接、未经独立验证的数据）。每条登记项给出唯一编号、类别、'
             '所需交付物与建议优先级；责任人与计划完成时间由项目组在评审后填写。</p>')
    o.append(h3('9.1', '登记规则', sid='s9-1'))
    TOC.append((2, 's9-1', '9.1 登记规则'))
    o.append(h4('9.1.1', '编号规则'))
    o.append(raw_table(['编号形式', '含义', '说明'], [
        ['<span class="mono">RD-01…RD-%02d</span>' % len(RD), '需求域', '第 2 章 %d 个需求域' % len(RD)],
        ['<span class="mono">TBD-组码-序号</span>', '待完善项', '本表主编号，序号按组内出现顺序编排'],
        ['<span class="mono">R-01…</span>', '风险 / 约束条目', '第 10 章风险与约束汇总'],
        ['<span class="mono">PROC / COMMON</span>', '流程节点 / 跨流程共用项', '第 8 章流程相关登记组'],
    ], cls='kv', widths=['26%', '22%', '52%']))
    o.append(h4('9.1.2', '登记分组与章节对应'))
    rows = [['<span class="mono">%s</span>' % g['code'], esc(g['name']), esc(g['chapter']),
             '<a href="#reg-%s">%d 条</a>' % (g['code'], len(group_items(g['code'])))]
            for g in GROUPS if group_items(g['code'])]
    o.append(raw_table(['组码', '分组名称', '所属章节', '条目数'], rows, cls='kv',
                       widths=['16%', '40%', '30%', '14%']))
    o.append(h4('9.1.3', '类别与所需交付物'))
    o.append(raw_table(['类别', '所需交付物（建议）'],
                       [[esc(c['name']), esc(c['deliver'])] for c in META['cats']],
                       cls='kv', widths=['28%', '72%']))
    o.append('<p class="muted">类别按关键词规则自动归类，仅作初筛；评审时可人工调整。</p>')
    o.append(h4('9.1.4', '优先级与状态'))
    o.append(raw_table(['优先级', '含义（建议，待评审）'],
                       [[prio_badge(p['code']), esc(p['desc'])] for p in META['prio']],
                       cls='kv', widths=['16%', '84%']))
    o.append(raw_table(['状态', '含义'], [[esc(s['name']), esc(s['desc'])] for s in META['status']],
                       cls='kv', widths=['16%', '84%']))
    o.append('<p class="muted">登记项状态、责任人、计划与备注均在 <span class="mono">src/register/&lt;组码&gt;/</span> '
             '下的条目文件中维护，修改后重新构建即可更新本册。</p>')

    o.append(h3('9.2', '统计概览', sid='s9-2'))
    TOC.append((2, 's9-2', '9.2 统计概览'))
    p0 = len([e for e in REG if e['prio'] == 'P0'])
    groups = len([g for g in GROUPS if group_items(g['code'])])
    chapters = len(set(e['chapter'].split(' ')[0].split('.')[0] for e in REG))
    o.append('<div class="stats">'
             '<div class="stat"><span class="num">%d</span><span class="lbl">待完善项总数</span></div>'
             '<div class="stat"><span class="num">%d</span><span class="lbl">建议 P0（优先闭环）</span></div>'
             '<div class="stat"><span class="num">%d</span><span class="lbl">登记分组</span></div>'
             '<div class="stat"><span class="num">%d</span><span class="lbl">涉及章节</span></div>'
             '</div>' % (len(REG), p0, groups, chapters))
    for cid, cap, cls in (('chart-group', '图 6：各登记分组待完善项数量', 'chart tall'),
                          ('chart-cat', '图 7：待完善项类别分布', 'chart'),
                          ('chart-prio', '图 8：建议优先级分布', 'chart short')):
        o.append('<figure class="chart-figure"><figcaption>%s</figcaption>'
                 '<div id="%s" class="%s"></div></figure>' % (cap, cid, cls))

    o.append(h3('9.3', '登记表', sid='s9-3'))
    TOC.append((2, 's9-3', '9.3 登记表'))
    o.append('<div class="reg-filter">'
             '<input id="reg-search" type="search" placeholder="搜索待完善项内容 / 编号…">'
             '<select id="reg-group"><option value="">全部分组</option>%s</select>'
             '<select id="reg-prio"><option value="">全部优先级</option>'
             '<option value="P0">P0</option><option value="P1">P1</option><option value="P2">P2</option></select>'
             '<select id="reg-cat"><option value="">全部类别</option>%s</select>'
             '<select id="reg-status"><option value="">全部状态</option>%s</select>'
             '<button id="reg-reset" type="button">重置</button>'
             '<span id="reg-count"></span></div>'
             % (''.join('<option value="%s">%s</option>' % (g['code'], esc(g['name']))
                        for g in GROUPS if group_items(g['code'])),
                ''.join('<option value="%s">%s</option>' % (c['name'], esc(c['name'])) for c in META['cats']),
                ''.join('<option value="%s">%s</option>' % (s['name'], esc(s['name'])) for s in META['status'])))
    for g in GROUPS:
        items = group_items(g['code'])
        if not items:
            continue
        o.append('<h4 id="reg-%s">%s<span class="count">%d 条</span></h4>' % (g['code'], esc(g['name']), len(items)))
        rows = []
        for e in items:
            owner = esc(e.get('owner') or '') + (' / ' + esc(e['due']) if e.get('due') else '')
            rows.append([
                '<span class="mono">%s</span>' % e['id'],
                esc(e['text']) + ('<div class="srcnote">%s</div>' % esc(e['note']) if e.get('note') else ''),
                esc(e['cat']), esc(e['deliver']), prio_badge(e['prio']),
                '<span class="st st-%s">%s</span>' % (e.get('status', '待办'), esc(e.get('status', '待办'))),
                owner or '<span class="todo">待定</span>', esc(e['source'])])
        tbl = raw_table(['编号', '待完善内容', '类别', '所需交付物（建议）', '优先级', '状态',
                         '责任人 / 计划', '来源'], rows, cls='reg',
                        widths=['10%', '27%', '11%', '15%', '6%', '7%', '11%', '13%'])
        tbl = tbl.replace('<tbody>', '<tbody data-group="%s">' % g['code'], 1)
        for e in items:
            tbl = tbl.replace('<tr><td><span class="mono">%s</span>' % e['id'],
                              '<tr id="%s" data-prio="%s" data-cat="%s" data-status="%s">'
                              '<td><span class="mono">%s</span>' % (e['id'].lower(), e['prio'],
                                                                    esc(e['cat']), esc(e.get('status', '待办')),
                                                                    e['id']), 1)
        o.append(tbl)

    o.append(h3('9.4', '填写与闭环要求', sid='s9-4'))
    TOC.append((2, 's9-4', '9.4 填写与闭环要求'))
    o.append('<ol>'
             '<li>评审时逐组确认登记项的类别、优先级与所需交付物，可人工调整或合并条目。</li>'
             '<li>为每条登记项指定责任人与计划完成时间，状态由“待办”转为“进行中”。</li>'
             '<li>补充完成后在条目文件的 <span class="mono">note</span> 字段填写结论与依据编号'
             '（计算书、仿真报告、测试记录、评审纪要等），状态转为“已确认”。</li>'
             '<li>涉及第 8 章流程节点的条目（<span class="mono">TBD-PROC-nn</span>）确认后回填 8.1 对应步骤，'
             '并在附录 D 迭代记录中登记版本与日期。</li>'
             '<li>每轮迭代更新条目文件后重新构建本册，统计与图表自动同步。</li>'
             '</ol>')
    o.append('</section>')
    return '\n'.join(o)


# ---------------------------------------------------------------- 第 10 章 风险
def ch10():
    o = ['<section class="chapter">', h2('10', '风险与约束汇总', '汇总 · 原稿表述', 'b-risk', 'ch10')]
    TOC.append((1, 'ch10', '10 风险与约束汇总'))
    o.append('<p>本章汇总原稿各章节中明确写出的“主要限制 / 关键风险与约束 / 不适合照搬”等表述，'
             '除 <span class="mono">R-27</span>（本册评审新增：D-27 质量余量偏差）外，未新增原稿之外的风险判断；'
             '每条给出所属章节与关联登记组，便于与第 9 章登记项对照闭环。</p>')
    rows = [['<span class="mono">%s</span>' % r['id'], esc(r['desc']), esc(r['chapter']), esc(r['source']),
             '<a href="#reg-%s">%s</a>' % (r['group'], r['group']) if group_items(r['group'])
             else esc(r['group'])] for r in RISKS]
    o.append(raw_table(['编号', '风险 / 约束（原稿表述）', '所属章节', '原稿出处', '关联登记组'],
                       rows, cls='risk', widths=['8%', '52%', '14%', '12%', '14%']))
    o.append('</section>')
    return '\n'.join(o)


# ---------------------------------------------------------------- 附录 B/C/D/F
def appendix_b():
    o = ['<section class="chapter">', h2('附录 B', '术语与缩略语', cid='appB')]
    TOC.append((1, 'appB', '附录 B 术语与缩略语'))
    o.append('<p class="muted">本表依据原稿各章节的表述整理，个别条目采用通用定义；出处列指向本册章节。</p>')
    o.append(raw_table(['术语 / 缩略语', '说明', '出处'],
                       [[esc(g['term']), esc(g['desc']), esc(g['source'])] for g in GLOSSARY],
                       cls='glossary', widths=['26%', '58%', '16%']))
    o.append('</section>')
    return '\n'.join(o)


def appendix_c():
    o = ['<section class="chapter">', h2('附录 C', '参考资料与链接（原稿引用汇总）', cid='appC')]
    TOC.append((1, 'appC', '附录 C 参考资料与链接'))
    o.append('<p class="muted">以下链接均来自原稿引用，标准化仅做汇总与去重，未逐一复核链接有效性，'
             '也未对所引资料的数据做独立核实。</p>')
    seen, groups = set(), {}
    for l in LINKS:
        if l['url'] in seen:
            continue
        seen.add(l['url'])
        groups.setdefault(l['chapter'], []).append(l['url'])
    n = 0
    for chapter, urls in groups.items():
        o.append('<h4>%s</h4>' % esc(chapter))
        items = []
        for u in urls:
            n += 1
            items.append('<li id="cite-%d"><a class="src-url" href="%s" target="_blank" rel="noopener">%s</a></li>'
                         % (n, u.replace(' ', '%20'), esc(u)))
        o.append('<ol class="sources">%s</ol>' % ''.join(items))
    o.append('<p class="muted">合计 %d 条链接。</p>' % n)
    o.append('</section>')
    return '\n'.join(o)


def appendix_d():
    o = ['<section class="chapter">', h2('附录 D', '迭代记录', cid='appD')]
    TOC.append((1, 'appD', '附录 D 迭代记录'))
    rows = [[esc(i['version']), esc(i['date']), esc(i['note']), esc(i['sign'])] for i in ITER]
    for _ in range(2):
        rows.append(['<span class="todo">待填</span>'] * 4)
    o.append(raw_table(['版本', '日期', '变更说明', '编制 / 审核'], rows, cls='kv',
                       widths=['10%', '14%', '60%', '16%']))
    o.append('<p class="muted">后续每轮迭代须在本表登记版本与日期，并同步更新第 9 章登记表状态与第 8 章流程节点。'
             '本表数据维护在 <span class="mono">src/content/iterations.yaml</span>。</p>')
    o.append('</section>')
    return '\n'.join(o)


def appendix_f():
    o = ['<section class="chapter">', h2('附录 F', 'P0 评审清单与关键决策点', '评审用', 'b-todo', 'appF')]
    TOC.append((1, 'appF', '附录 F P0 评审清单与关键决策点'))
    o.append('<p>本附录由登记表数据自动生成，用于下一轮评审：先确认关键决策点，再逐条指派 P0 登记项的'
             '责任人与计划。修改 <span class="mono">src/register/</span> 下的条目文件后重新构建，本附录自动同步。</p>')
    import audit
    o.append(h3('F.1', '关键决策点'))
    o.append(audit.decisions_table())
    o.append(h3('F.2', '决议记录'))
    o.append(audit.decisions_record())
    o.append(h3('F.3', 'P0 登记项清单（%d 条）' % len([e for e in REG if e['prio'] == 'P0'])))
    for g in GROUPS:
        items = [e for e in group_items(g['code']) if e['prio'] == 'P0']
        if not items:
            continue
        o.append('<h4 id="p0-%s">%s<span class="count">%d 条</span></h4>' % (g['code'], esc(g['name']), len(items)))
        rows = [['<a class="mono" href="#%s">%s</a>' % (e['id'].lower(), e['id']), esc(e['text']),
                 esc(e['cat']), esc(e['deliver']), esc(e['source'])] for e in items]
        o.append(raw_table(['编号', '待完善内容', '类别', '所需交付物（建议）', '来源'], rows, cls='reg',
                           widths=['11%', '40%', '14%', '20%', '15%']))
    o.append('</section>')
    return '\n'.join(o)


# ---------------------------------------------------------------- 封面 / 文档控制 / 目录 / 导航
BRAND = ('<div class="brand">%s<div class="brand-text"><span class="wm-cn">业火红莲</span>'
         '<span class="wm-en">YHHL · EMBER LOTUS MECHA</span></div></div>') % VI.mark('grad')


def current_version():
    """当前版本与日期取自 iterations.yaml 末条，避免封面/导航与迭代记录脱节。"""
    it = ITER[-1]
    return it['version'], it['date']


def cover():
    ver, date = current_version()
    meta = [('文档名称', TITLE), ('文档编号', 'YHHL-FA-001（待定）'), ('版本', ver),
            ('日期', date), ('密级', '待定（建议：内部）'), ('编制 / 审核 / 批准', '待签署（见文档控制）'),
            ('当前状态', '待评审'), ('替代文件', '《设计流程待完善清单（持续迭代版）》v0.1（2026-12-12）')]
    rows = ''.join('<tr><th>%s</th><td>%s</td></tr>' % (esc(k), esc(v)) for k, v in meta)
    return ('<header class="cover"><div class="cover-inner">%s'
            '<div class="kicker">方案册 · %s</div>'
            '<h1>决胜未来<span>多功能用途可穿戴全封闭式外骨骼机甲 方案册</span></h1>'
            '<p class="sub">覆盖需求体系、动力与推进、头盔显示与多模态输入、DBD / 离子风技术专题、'
            '短时飞行与吸附辅助方案、平台形态与总体架构、研发流程与里程碑，'
            '并附待完善事项登记表、风险约束汇总与视觉识别系统（VI）规范。</p>'
            '<table class="cover-meta">%s</table></div></header>') % (BRAND, ver, rows)


def doc_control():
    o = ['<section class="chapter" id="docctl"><h2><span class="hnum">文档控制</span>'
         '<span class="htitle">文档信息、签署与阅读指南</span></h2>']
    o.append(h3('一', '审批签署'))
    o.append(raw_table(['角色', '姓名', '签字', '日期'],
                       [[r, '<span class="todo">待填</span>', '<span class="todo">待填</span>',
                         '<span class="todo">待填</span>'] for r in ('编制', '校核', '审核', '批准')],
                       cls='kv', widths=['16%', '28%', '28%', '28%']))
    o.append(h3('二', '阅读指南与图例'))
    o.append('<p>本册按“方案正文 + 登记表”组织：正文只保留方案内容，所有待确认 / 待补充内容统一登记于第 9 章，'
             '正文对应位置以链接指向登记表条目。</p>')
    o.append(raw_table(['标记', '含义'], [
        ['<span class="badge b-core">核心系统</span>', '第 3、7 章：决定总体方案成立的系统与架构决策'],
        ['<span class="badge b-verify">待验证</span>', '原稿标注“待验证版”的专题章节'],
        ['<span class="badge b-req">需求拆解 · 待确认</span>', '第 2 章需求域，指标与接口待确认'],
        ['<span class="badge b-todo">待完善</span>', '原稿标注“待完善版”的章节'],
        ['<span class="badge b-flow">流程基线</span>', '第 8 章研发流程与里程碑'],
        ['<span class="badge b-reg">登记表</span>', '第 9 章待完善事项登记表'],
        ['<span class="badge b-risk">汇总</span>', '第 10 章风险与约束汇总'],
        ['<div class="callout idea" style="margin:0"><span class="tag">原始想法（原稿保留）</span></div>',
         '原稿中用户原始想法 / 猜想 / 澄清，原文保留，不做改写'],
        ['<div class="callout concl" style="margin:0"><span class="tag">结论</span></div>',
         '原稿中明确给出的结论或工程判断'],
        ['<span class="prio p0">P0</span> <span class="prio p1">P1</span> <span class="prio p2">P2</span>',
         '建议优先级：P0 优先闭环 / P1 纳入本轮迭代 / P2 预研跟踪（待评审）'],
        ['<span class="todo">待填</span>', '需项目组填写的内容（目标值、责任人、计划、签署等）'],
        ['<span class="mono">TBD-组码-序号</span>', '待完善项编号，点击可跳转至登记表对应行'],
    ], cls='kv', widths=['30%', '70%']))
    o.append(h3('三', '使用方式'))
    o.append('<ol>'
             '<li>评审：按章节顺序通读，重点关注第 2 章需求域、第 3 章动力架构、第 7 章平台形态与第 10 章风险；'
             '决策点见附录 F。</li>'
             '<li>任务分解：以第 9 章登记表与附录 F 的 P0 清单为底稿，确认类别、优先级与所需交付物，指派责任人与计划。</li>'
             '<li>迭代：修改 <span class="mono">src/</span> 下的数据文件后重新构建，并在附录 D 登记版本与日期。</li>'
             '</ol>')
    o.append('</section>')
    return '\n'.join(o)


def toc_page():
    items, cur = [], None
    for level, cid, title in TOC:
        if level == 1:
            if cur:
                items.append(cur)
            cur = ['<li><a href="#%s">%s</a>' % (cid, esc(title)), []]
        elif level == 2 and cur is not None:
            cur[1].append('<li><a href="#%s">%s</a></li>' % (cid, esc(title)))
    if cur:
        items.append(cur)
    lis = ''.join('%s%s</li>' % (li, '<ol>%s</ol>' % ''.join(sub) if sub else '') for li, sub in items)
    return ('<section class="chapter" id="tocpage"><h2><span class="hnum">目录</span>'
            '<span class="htitle">章节索引</span></h2><ol class="tocpage">%s</ol></section>' % lis)


def nav():
    items, cur = [], None
    for level, cid, title in TOC:
        if level == 1:
            if cur:
                items.append(cur)
            cur = ['<li><a href="#%s">%s</a>' % (cid, esc(title)), [], []]
        elif level == 2 and cur is not None:
            cur[1].append('<li><a href="#%s">%s</a></li>' % (cid, esc(title)))
        elif level == 3 and cur is not None:
            cur[2].append('<li><a href="#%s">%s</a></li>' % (cid, esc(title)))
    if cur:
        items.append(cur)
    out = []
    for li, sub, sub3 in items:
        s2 = '<ol>%s</ol>' % ''.join(sub) if sub else ''
        s3 = '<ol>%s</ol>' % ''.join(sub3) if sub3 else ''
        out.append('%s%s%s</li>' % (li, s2, s3))
    ver, date = current_version()
    brand = ('<div class="toc-brand">%s<span>业火红莲<small>方案册 %s · %s</small></span></div>'
             % (VI.mark('grad'), esc(ver), esc(date)))
    return ('<nav class="toc"><details open><summary>目录导航</summary>%s<ol>%s</ol></details></nav>'
            % (brand, ''.join(out)))


def footer():
    ver, date = current_version()
    return ('<footer class="docfoot">'
            '<p>本册由《设计流程待完善清单（持续迭代版）》v0.1 标准化生成，%s · %s · 待评审。'
            '原稿技术内容、用户原始想法与公开资料链接均予保留；所有“建议”项与登记表元数据需经评审确认。</p>'
            '<div class="sources"><h4>资料来源</h4><ol>'
            '<li id="src-1"><span class="src-title">用户上传文档《设计流程待完善清单.docx》'
            '（设计流程待完善清单（持续迭代版）v0.1，2026-12-12）</span>'
            '<span class="src-url">User-uploaded document</span></li></ol></div></footer>') % (esc(ver), esc(date))


# ---------------------------------------------------------------- 资源
def charts_js():
    groups = [[g['code'], g['name'], len(group_items(g['code']))] for g in GROUPS if group_items(g['code'])]
    cats = {}
    for e in REG:
        cats[e['cat']] = cats.get(e['cat'], 0) + 1
    cats = sorted(cats.items(), key=lambda x: -x[1])
    prios = [[p, len([e for e in REG if e['prio'] == p])] for p in ('P0', 'P1', 'P2')]
    data = {'groups': groups, 'cats': cats, 'prios': prios}
    return tpl('charts.js.tpl').replace('/*__DATA__*/', json.dumps(data, ensure_ascii=False))


REGISTER_JS = '''(function () {
  var toc = document.querySelector('.toc details');
  if (toc && window.matchMedia) {
    var mq = window.matchMedia('(max-width:1000px)');
    var syncToc = function () { toc.open = !mq.matches; };
    syncToc();
    if (mq.addEventListener) { mq.addEventListener('change', syncToc); }
  }
  function syncStick() {
    var bar = document.querySelector('.reg-filter');
    document.documentElement.style.setProperty('--stick', (bar ? bar.offsetHeight : 0) + 'px');
  }
  syncStick();
  window.addEventListener('resize', syncStick);
  window.addEventListener('load', syncStick);
  var search = document.getElementById('reg-search');
  if (!search) { return; }
  var sel = {
    group: document.getElementById('reg-group'),
    prio: document.getElementById('reg-prio'),
    cat: document.getElementById('reg-cat'),
    status: document.getElementById('reg-status')
  };
  var reset = document.getElementById('reg-reset');
  var counter = document.getElementById('reg-count');
  var rows = Array.prototype.slice.call(document.querySelectorAll('table.reg tbody tr'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('h4[id^="reg-"]'));

  function apply() {
    var q = search.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (tr) {
      var ok = (!q || tr.textContent.toLowerCase().indexOf(q) >= 0) &&
               (!sel.group.value || tr.parentNode.getAttribute('data-group') === sel.group.value) &&
               (!sel.prio.value || tr.getAttribute('data-prio') === sel.prio.value) &&
               (!sel.cat.value || tr.getAttribute('data-cat') === sel.cat.value) &&
               (!sel.status.value || tr.getAttribute('data-status') === sel.status.value);
      tr.classList.toggle('hidden', !ok);
      if (ok) { shown++; }
    });
    groups.forEach(function (h) {
      var tbl = h.nextElementSibling;
      var visible = tbl ? tbl.querySelectorAll('tbody tr:not(.hidden)').length : 0;
      h.classList.toggle('hidden', visible === 0);
    });
    counter.textContent = '显示 ' + shown + ' / ' + rows.length + ' 条';
  }

  [search].concat(Object.keys(sel).map(function (k) { return sel[k]; })).forEach(function (el) {
    el.addEventListener('input', apply);
    el.addEventListener('change', apply);
  });
  reset.addEventListener('click', function () {
    search.value = '';
    Object.keys(sel).forEach(function (k) { sel[k].value = ''; });
    apply();
  });
  apply();
})();
'''


# ---------------------------------------------------------------- 入口跳转
def entry_redirect():
    """根 index.html：旧锚点映射到 v3/ 对应页；无 JS 时用 meta refresh 兜底到 v3/。

    legacy hash 规则（与 classic.html 的锚点一致）：
      #ch1…#ch8            → v3/chapter-0N.html
      #ch9                 → v3/register.html           （v3 的登记表就是第 9 章）
      #ch10                → v3/decisions.html          （v3 的风险与约束汇总在第 10 章）
      #appA…#appG          → classic.html#appA…（classic.html 保留附录 A–G 锚点）
      #reg-<组码>          → v3/register.html?g=<组码>   （v3 的登记组筛选走查询串，不是 hash）
      #tbd-<组码>-<序号>   → v3/register.html#tbd-…      （v3 条目 id 为 TBD-…，前端自行大写匹配）
      #decisions-<D-xx>    → v3/decisions.html#decisions-D-xx
      #risk-<R-xx>         → v3/decisions.html#risk-r-xx （v3 风险卡 id 为小写）
      其余                 → v3/#<原 hash>
    """
    return '''<!-- Generated by Trae Work -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>业火红莲 · 决胜未来 方案册</title>
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=v3/">
<style>
  html, body { margin: 0; height: 100%; }
  body {
    display: flex; align-items: center; justify-content: center;
    background: #0b0b0d; color: #e8e6e3;
    font: 15px/1.7 -apple-system, "Segoe UI", "Noto Sans SC", sans-serif;
  }
  a { color: #e2413c; }
</style>
<script>
  (function () {
    function map(hash) {
      var h = String(hash || '').replace(/^#/, '');
      var m;
      if (!h) return 'v3/';
      m = h.match(/^ch([1-8])$/i);
      if (m) return 'v3/chapter-0' + m[1] + '.html';
      m = h.match(/^ch(9|10)$/i);
      if (m) return m[1] === '9' ? 'v3/register.html' : 'v3/decisions.html';
      m = h.match(/^app([a-g])$/i);
      if (m) return 'classic.html#app' + m[1].toUpperCase();
      m = h.match(/^reg-(.+)$/i);
      if (m) return 'v3/register.html?g=' + encodeURIComponent(m[1].toUpperCase());
      if (/^tbd-/i.test(h)) return 'v3/register.html#' + h;
      if (/^decisions-/i.test(h)) return 'v3/decisions.html#' + h;
      m = h.match(/^risk-(.+)$/i);
      if (m) return 'v3/decisions.html#risk-' + m[1].toLowerCase();
      return 'v3/#' + h;
    }
    var to = map(location.hash);
    if (to.indexOf('?') < 0) to += location.search;
    location.replace(new URL(to, location.href).href);
  })();
</script>
</head>
<body>
<p>正在进入新版方案册 <a href="v3/">v3/</a>…</p>
</body>
</html>
'''


# ---------------------------------------------------------------- 主流程
def main():
    load_data()
    parts = []
    for cid in CHAPTER_ORDER:
        parts.append(render_chapter(load('content/chapters/%s.yaml' % cid)))
    parts.append(ch9())
    parts.append(ch10())
    parts.append(render_chapter(load('content/chapters/appA.yaml')))
    parts.append(appendix_b())
    parts.append(appendix_c())
    parts.append(appendix_d())
    parts.append(VI.appendix_e())
    TOC.append((1, 'appE', '附录 E 视觉识别系统（VI）规范'))
    parts.append(appendix_f())
    import audit
    parts.append(audit.appendix_g())

    body = '\n'.join(parts)
    page = '''<!-- Generated by Trae Work -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>%s</title>
<link rel="icon" type="image/svg+xml" href="./assets/favicon.svg">
<link rel="stylesheet" href="./assets/style.css">
</head>
<body>
<div class="layout">
%s
<main>
%s
%s
%s
%s
</main>
</div>
<script src="./_shared/js/echarts.min.js"></script>
<script src="./_shared/js/mermaid.min.js"></script>
<script src="./assets/diagrams.js"></script>
<script src="./assets/charts.js"></script>
<script src="./assets/register.js"></script>
</body>
</html>
''' % (esc(TITLE), nav(), cover(), doc_control(), toc_page(), body + '\n' + footer())

    os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
    with open(os.path.join(ROOT, 'classic.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(entry_redirect())
    with open(os.path.join(ROOT, 'assets', 'style.css'), 'w', encoding='utf-8') as f:
        f.write(tpl('style.css'))
    with open(os.path.join(ROOT, 'assets', 'charts.js'), 'w', encoding='utf-8') as f:
        f.write(charts_js())
    with open(os.path.join(ROOT, 'assets', 'register.js'), 'w', encoding='utf-8') as f:
        f.write(REGISTER_JS)
    with open(os.path.join(ROOT, 'assets', 'diagrams.js'), 'w', encoding='utf-8') as f:
        f.write(tpl('diagrams.js'))
    with open(os.path.join(ROOT, 'assets', 'favicon.svg'), 'w', encoding='utf-8') as f:
        f.write(VI.favicon_svg())
    print('章节文件: %d | 登记项: %d | 风险: %d | 术语: %d | 链接: %d | 目录条目: %d'
          % (len(CHAPTER_ORDER) + 1, len(REG), len(RISKS), len(GLOSSARY), len(LINKS), len(TOC)))


if __name__ == '__main__':
    main()
