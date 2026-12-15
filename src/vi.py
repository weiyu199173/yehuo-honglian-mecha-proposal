# -*- coding: utf-8 -*-
"""业火红莲 · 视觉识别系统（VI）：标志、配色、拓展图形与规范页。"""
import html

# ---------------------------------------------------------------- 配色
PALETTE = [
    ('业火红', 'Ember Red', '#C8102E', '主色：标志、章节编号、关键结论与 P0 标记'),
    ('炽焰橙', 'Flame Orange', '#FF6A13', '辅助：标志渐变、能量/高温/推进类图形'),
    ('冷钢青', 'Steel Cyan', '#0E6E8C', '辅助：链接、接口与流程类标注、次级信息'),
    ('深空黑', 'Deep Space', '#0B0D12', '底色：封面、导航、深色界面与反白标志'),
    ('钛灰', 'Titanium', '#8B9199', '中性：次要文字、分隔线、禁用与待办状态'),
    ('冷光白', 'Cold White', '#F4F5F7', '中性：深色底上的标题与正文'),
    ('熔金', 'Molten Gold', '#E0A526', '点缀：数据高亮、警示与待确认状态'),
]

DARK = {'bg': '#0B0D12', 'bg2': '#14171F', 'ink': '#F4F5F7', 'muted': '#9AA0A8', 'rule': '#262A33'}

# ---------------------------------------------------------------- 标志
# 图形标：棱角眼形（上/下眼睑在左右两端留出切缝）+ 红莲瞳（菱形瞳孔带竖向切缝）+ 两侧莲瓣
LIDS = ('M2 58 L30 32 L52 32 L60 24 L68 32 L90 32 L118 58 L88 44 L32 44 Z '
        'M2 66 L30 92 L52 92 L60 100 L68 92 L90 92 L118 66 L88 76 L32 76 Z')
IRIS = 'M60 42 L74 60 L60 78 L46 60 Z M60 51 L63.5 60 L60 69 L56.5 60 Z'
PETALS = 'M37 53 L44 60 L37 67 L30 60 Z M83 53 L90 60 L83 67 L76 60 Z'


_MARK_SEQ = [0]


def mark(color='grad', cls='mark', size=None):
    """标志图形标。color: grad | red | white | black | cyan。"""
    style = ' style="width:%s;height:%s"' % (size, size) if size else ''
    if color == 'grad':
        _MARK_SEQ[0] += 1
        gid = 'yhhlg-%d' % _MARK_SEQ[0]
        defs = ('<defs><linearGradient id="%s" x1="0" y1="0" x2="1" y2="1">'
                '<stop offset="0" stop-color="#C8102E"/><stop offset="1" stop-color="#FF6A13"/>'
                '</linearGradient></defs>' % gid)
        fill = 'url(#%s)' % gid
    else:
        defs = ''
        fill = {'red': '#C8102E', 'white': '#F4F5F7', 'black': '#0B0D12', 'cyan': '#0E6E8C'}[color]
    return ('<svg class="%s" viewBox="0 0 120 120" role="img" aria-label="业火红莲标志"%s>%s'
            '<path fill="%s" d="%s"/><path fill="%s" fill-rule="evenodd" d="%s"/>'
            '<path fill="%s" d="%s"/></svg>'
            % (cls, style, defs, fill, LIDS, fill, IRIS, fill, PETALS))


def favicon_svg():
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
            '<rect width="120" height="120" rx="22" fill="#0B0D12"/>'
            '<path fill="#C8102E" d="%s"/><path fill="#C8102E" fill-rule="evenodd" d="%s"/>'
            '<path fill="#FF6A13" d="%s"/></svg>' % (LIDS, IRIS, PETALS))


def wordmark(dark=False):
    return ('<span class="wm"><span class="wm-cn">业火红莲</span>'
            '<span class="wm-en">YHHL · EMBER LOTUS MECHA</span></span>')


# ---------------------------------------------------------------- 规范页
def appendix_e():
    o = ['<section class="chapter"><h2 id="appE"><span class="hnum">附录 E</span>'
         '<span class="htitle">视觉识别系统（VI）规范</span>'
         '<span class="badge b-core">v1.1</span></h2>']
    o.append('<p>本附录定义业火红莲机甲项目的视觉识别基线，供方案册、对外材料、网页与后续产品界面统一使用。'
             '标志以“棱角之眼 + 红莲之瞳”为母题：眼形由上下两片斜切眼睑构成，左右两端留出切缝；'
             '瞳孔为带竖向切缝的菱形，两侧各一片莲瓣，整体可单色呈现，便于在不同介质与尺寸下复用。</p>')

    o.append('<h3><span class="hnum">E.1</span>标志构成与版本</h3>')
    cards = [
        ('主标志（渐变）', mark('grad'), 'light'),
        ('单色红', mark('red'), 'light'),
        ('反白（深色底）', mark('white'), 'dark'),
        ('单色黑（印刷/单色稿）', mark('black'), 'light'),
        ('冷钢青（次级场景）', mark('cyan'), 'light'),
        ('横版组合', mark('grad') + wordmark(), 'light'),
        ('横版组合（深色底）', mark('white') + wordmark(), 'dark'),
    ]
    o.append('<div class="vi-grid">%s</div>' % ''.join(
        '<div class="vi-card %s"><div class="vi-stage">%s</div><div class="vi-cap">%s</div></div>'
        % (cls, svg, html.escape(name)) for name, svg, cls in cards))

    o.append('<h3><span class="hnum">E.2</span>标志规范</h3>')
    o.append('<div class="table-wrap"><table class="kv"><colgroup><col style="width:22%">'
             '<col style="width:78%"></colgroup><thead><tr><th>项目</th><th>规范</th></tr></thead><tbody>'
             '<tr><td>安全间距</td><td>以标志高度的 1/2（0.5H）为最小安全间距，四周不得侵入其他元素</td></tr>'
             '<tr><td>最小尺寸</td><td>屏幕端图形标不小于 24 px；印刷端不小于 8 mm；'
             '小于该尺寸时仅使用图形标，不使用文字组合</td></tr>'
             '<tr><td>色彩使用</td><td>首选渐变主标志；深色底使用反白版；单色印刷、刻印、激光打标使用单色黑或单色红</td></tr>'
             '<tr><td>禁止用法</td><td>禁止拉伸变形、改变比例、旋转、加描边与投影、改变渐变方向、'
             '在低对比背景上使用、与其他图形叠加、替换字体</td></tr>'
             '<tr><td>文字组合</td><td>中文“业火红莲”使用思源黑体 Heavy；英文副标使用等宽字体，全大写并加宽字距</td></tr>'
             '</tbody></table></div>')

    o.append('<h3><span class="hnum">E.3</span>标准配色</h3>')
    o.append('<div class="vi-grid swatches">%s</div>' % ''.join(
        '<div class="vi-card"><div class="vi-swatch" style="background:%s"></div>'
        '<div class="vi-name">%s <span class="mono">%s</span></div>'
        '<div class="vi-hex mono">%s</div><div class="vi-use">%s</div></div>'
        % (hexv, html.escape(cn), html.escape(en), hexv, html.escape(use))
        for cn, en, hexv, use in PALETTE))
    o.append('<p class="muted">网页端以“业火红 + 深空黑 + 冷光白”为主，熔金仅用于数据高亮与待确认状态；'
             '正文长阅读保持浅色底，深色仅用于封面、导航等品牌展示面。</p>')
    o.append('<p class="muted">暗场显示层派生色（D-05 已定）：发光红 <span class="mono">#FF3A24</span> 仅用于暗底小字、'
             '承力 / 热流与交互态，纸面仍用业火红 <span class="mono">#C8102E</span>；银色以钛灰 '
             '<span class="mono">#8B9199</span> 承担。派生色只提明度 / 饱和，色相不变，不构成新主色。</p>')

    o.append('<h3><span class="hnum">E.4</span>字体</h3>')
    o.append('<div class="table-wrap"><table class="kv"><colgroup><col style="width:22%">'
             '<col style="width:38%"><col style="width:40%"></colgroup><thead><tr><th>用途</th><th>字体</th>'
             '<th>说明</th></tr></thead><tbody>'
             '<tr><td>中文标题</td><td>思源黑体 Heavy / 苹方 Semibold</td><td>章节标题、封面主标题</td></tr>'
             '<tr><td>中文正文</td><td>思源黑体 Regular / 苹方 Regular</td><td>正文 16px，行高 1.75</td></tr>'
             '<tr><td>编号与数据</td><td>JetBrains Mono</td><td>章节编号、登记表编号、参数与代码</td></tr>'
             '<tr><td>英文副标</td><td>JetBrains Mono，全大写</td><td>字距 0.08em，仅作辅助信息</td></tr>'
             '</tbody></table></div>')

    o.append('<h3><span class="hnum">E.5</span>拓展图形</h3>')
    o.append('<p>拓展图形由标志的“斜切”母题派生，用于章节分隔、编号徽章、背景底纹与数据标注，'
             '在无标志的场景下保持识别一致。</p>')
    o.append('<div class="vi-grid">'
             '<div class="vi-card"><div class="vi-stage"><div class="ext-slash"></div></div>'
             '<div class="vi-cap">斜切分割线：章节与模块分隔</div></div>'
             '<div class="vi-card"><div class="vi-stage"><div class="ext-corner"><span>03</span></div></div>'
             '<div class="vi-cap">角标编号：章节与步骤序号</div></div>'
             '<div class="vi-card"><div class="vi-stage"><div class="ext-grid"></div></div>'
             '<div class="vi-cap">网格底纹：封面与深色背景</div></div>'
             '<div class="vi-card"><div class="vi-stage"><div class="ext-bar"><i></i></div></div>'
             '<div class="vi-cap">数据条：指标与进度标注</div></div>'
             '</div>')

    o.append('<h3><span class="hnum">E.6</span>应用与演进</h3>')
    o.append('<ol>'
             '<li>本册网页为项目对外展示主渠道之一：封面与导航使用深色品牌面，正文保持浅色阅读面，'
             '标志、章节编号、分割线与配色均按本附录执行。</li>'
             '<li>对外材料（评审稿、汇报、图册）沿用同一套标志、配色与拓展图形，'
             '新增图形须从“斜切 / 眼形 / 莲瓣”母题派生，不得引入新的主色。</li>'
             '<li>VI 变更须在附录 D 迭代记录中登记版本；标志图形、配色与字体的调整属于破坏性变更，'
             '需同步更新本附录与网页样式。</li>'
             '<li>已定稿（D-05，2026-12-15）：标志沿用本版“棱角之眼 + 红莲之瞳 + 莲瓣”；英文副标 '
             'YHHL · EMBER LOTUS MECHA；动态标志只用于开场 / 换场，默认静音，prefers-reduced-motion 下退化为静态；'
             '主色为业火红 / 深空黑 / 钛灰（银），发光红 #FF3A24 仅作暗底显示层派生色。</li>'
             '</ol>')
    o.append('</section>')
    return '\n'.join(o)
