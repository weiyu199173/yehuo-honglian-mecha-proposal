# -*- coding: utf-8 -*-
"""附录 G：需求完整性、可行性与预留接口审查；以及关键决策点的状态与决议记录。"""
import os
import yaml

from build import load, raw_table, esc, h2, h3, h4, TOC, REG, group_items


def decisions():
    return load('content/decisions.yaml')


def decisions_table():
    rows = []
    for d in decisions():
        st = ('<span class="st st-已确认">已决</span>' if d.get('status') == '已决'
              else '<span class="st st-待办">待决</span>')
        rows.append(['<span class="mono">%s</span>' % d['id'],
                     '<strong>%s</strong><div class="srcnote">%s</div>' % (esc(d['title']), esc(d['chapter'])),
                     esc(d['question']), esc(d['impact']), esc(d['blocks']), st])
    return raw_table(['编号', '决策点', '待决问题', '影响范围', '关联登记项', '状态'], rows, cls='kv',
                     widths=['7%', '19%', '26%', '24%', '14%', '10%'])


def decisions_record():
    done = [d for d in decisions() if d.get('status') == '已决']
    if not done:
        return '<p class="muted">暂无已决事项。</p>'
    rows = [['<span class="mono">%s</span>' % d['id'], esc(d['title']), esc(d['decision']),
             esc(d.get('date', '')), esc(d.get('basis', ''))] for d in done]
    return raw_table(['编号', '决策点', '决议', '日期', '依据'], rows, cls='kv',
                     widths=['8%', '20%', '44%', '12%', '16%'])


def appendix_g():
    a = load('content/audit.yaml')
    o = ['<section class="chapter">',
         h2('附录 G', '需求完整性、可行性与预留接口审查', '评审用', 'b-todo', 'appG')]
    TOC.append((1, 'appG', '附录 G 需求完整性、可行性与预留接口审查'))
    o.append('<p>本附录回答三个问题：现有需求是否完整、每条需求是否至少理论可行、'
             '以及模块化是否留足了“以后能加新模块”的余量。缺口条目已同步登记为 '
             '<span class="mono">TBD-REQ-nn</span>（第 9 章）。</p>')
    rev = a.get('revision')
    if rev:
        o.append('<div class="callout concl"><span class="tag">修订状态</span><p>%s</p></div>'
                 % '<br>'.join(esc(x) for x in rev))

    o.append(h3('G.1', '审查结论'))
    o.append('<ol>%s</ol>' % ''.join('<li>%s</li>' % esc(s) for s in a['summary']))

    o.append(h3('G.2', '需求基线与 C 路线的匹配性'))
    o.append('<p>下列需求域按“人直接穿戴”撰写，与已决的 C 路线（人在决策层、机器人在执行末端）不匹配，'
             '需先重构再进入模块拆解，否则会按人体外骨骼拆模块。</p>')
    o.append(raw_table(a['mismatch']['headers'], a['mismatch']['rows'], cls='audit', widths=a['mismatch']['widths']))

    o.append(h3('G.3', '缺失需求清单'))
    o.append(raw_table(a['gaps']['headers'], a['gaps']['rows'], cls='audit', widths=a['gaps']['widths']))
    o.append('<p class="muted">每条缺口对应登记项 <span class="mono">TBD-REQ-nn</span>；'
             '新增需求域（RD-17 及以后）需在评审后写入第 2 章并补充正文。</p>')

    o.append(h3('G.4', '可行性分级与物理极限校核'))
    o.append('<p>分级口径：<strong>理论可行</strong>＝现有物理与工程框架内可实现；'
             '<strong>需突破</strong>＝原理可行但受当前技术或工程水平限制，只能降级使用或作储备；'
             '<strong>当前不可行</strong>＝违反现有物理框架或无可行工程路径，由门禁直接拦截。</p>')
    o.append(raw_table(a['feasibility']['headers'], a['feasibility']['rows'], cls='audit',
                       widths=a['feasibility']['widths']))
    o.append(h4('', '关键物理量与约束（量级参考，待核实）'))
    o.append(raw_table(a['limits']['headers'], a['limits']['rows'], cls='audit', widths=a['limits']['widths']))
    o.append('<p class="muted">上表为量级参考，用于判断需求是否触及物理极限；具体数值须由计算书或文献核实，'
             '已登记为待确认项。</p>')

    o.append(h3('G.5', '需求准入与变更控制（可行性门禁）'))
    o.append('<ol>%s</ol>' % ''.join('<li>%s</li>' % esc(s) for s in a['gate']))

    o.append(h3('G.6', '模块化预留要求（防止后期无法加装）'))
    o.append(raw_table(a['reserve']['headers'], a['reserve']['rows'], cls='audit', widths=a['reserve']['widths']))
    o.append('<p class="muted">预留指标应写入整机预算表与接口控制文件，并在阶段评审时核对；'
             '余量被消耗到阈值以下时须触发架构评审。</p>')

    o.append(h3('G.7', '建议的近期动作'))
    o.append('<ol>'
             '<li>先补 G-01（内嵌机器人载体需求）与 G-02（整机指标与预算分配），二者是 C 路线的需求基准。</li>'
             '<li>重构 RD-04、RD-06、RD-07、RD-15 四个需求域，按“操作者侧 / 机器人本体侧”拆分。</li>'
             '<li>建立可行性门禁与变更控制流程，后续新增需求一律先过门禁。</li>'
             '<li>把 G.6 的预留指标写入接口控制文件与预算表，作为阶段准出条件之一。</li>'
             '</ol>')
    o.append('</section>')
    return '\n'.join(o)
