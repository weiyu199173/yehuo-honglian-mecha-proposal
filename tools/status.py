#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""项目状态报告：任何 AI 推进前先跑这个，再读 WORKFLOW.md。

用法：python3 tools/status.py
"""
import glob
import os

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
STATE = os.path.join(ROOT, 'state')


def load(path):
    with open(path, encoding='utf-8') as f:
        return yaml.safe_load(f)


def main():
    road = load(os.path.join(STATE, 'roadmap.yaml'))
    qbank = load(os.path.join(STATE, 'questions.yaml'))
    dec = load(os.path.join(SRC, 'content', 'decisions.yaml'))
    meta = road['meta']
    print('=' * 68)
    print('项目：%s' % meta['project'])
    print('版本：%s ｜ 路线：%s' % (meta['current_version'], meta['route']))
    print('协议：%s ｜ 状态更新：%s' % (meta['protocol'], meta['last_updated']))
    print('节奏：%s' % road['pace']['rule'])
    rounds = qbank['meta']['rounds']
    cur = road['pace']['current_round']
    label = rounds.get(cur) or rounds.get(str(cur), '')
    print('当前轮次：第 %s 轮（%s）' % (cur, label))
    print('=' * 68)

    print('\n[推进队列]')
    for w in road['queue']:
        qs = ', '.join(w.get('question_refs') or []) or '（无提问，直接执行）'
        print('  %-6s %-4s 第%s轮 %-9s %s' % (w['id'], w['priority'], w['round'], w['status'], w['title']))
        print('         提问：%s' % qs)
        if w.get('depends_on'):
            print('         依赖：%s' % ', '.join(w['depends_on']))

    print('\n[决策点]')
    for d in dec:
        print('  %-6s %-6s %s' % (d['id'], d.get('status', '待决'), d['title']))
        if d.get('decision'):
            print('         决议：%s' % d['decision'][:60])

    reg = []
    for path in sorted(glob.glob(os.path.join(SRC, 'register', '*', '*.yaml'))):
        reg.append(load(path))
    print('\n[登记项] 共 %d 条' % len(reg))
    by_status = {}
    for e in reg:
        by_status[e.get('status', '待办')] = by_status.get(e.get('status', '待办'), 0) + 1
    print('  状态分布：%s' % '，'.join('%s %d' % (k, v) for k, v in sorted(by_status.items())))
    p0_unassigned = [e for e in reg if e.get('prio') == 'P0' and not (e.get('owner') or '').strip()]
    print('  P0 未指派责任人：%d 条' % len(p0_unassigned))
    groups = {}
    for e in p0_unassigned:
        groups[e['group']] = groups.get(e['group'], 0) + 1
    if groups:
        print('  分布：%s' % '，'.join('%s %d' % (k, v) for k, v in sorted(groups.items(), key=lambda x: -x[1])[:10]))

    print('\n[待研究]')
    if road.get('research'):
        for r in road['research']:
            print('  %s → %s' % (r.get('id'), r.get('file')))
    else:
        print('  无')

    nxt = [w for w in road['queue'] if w['status'] in ('pending', 'asking')]
    print('\n[下一步]')
    if nxt:
        w = nxt[0]
        print('  按队列应推进 %s：%s（%s）' % (w['id'], w['title'], w['priority']))
        print('  提问前先读 state/questions.yaml 的 %s，并补齐建议 / 理由 / 可行性 / 风险' % ', '.join(w.get('question_refs') or []))
        print('  完成后按 WORKFLOW.md 第 4、5 节执行并回写状态')
    else:
        print('  队列已清空：请把新发现的工作补进 state/roadmap.yaml 后再推进')
    print()


if __name__ == '__main__':
    main()
