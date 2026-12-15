#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""项目状态报告：任何 AI 推进前先跑这个，再读 WORKFLOW.md。

用法：python3 tools/status.py
"""
import glob
import os
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
STATE = os.path.join(ROOT, 'state')


def load(path):
    with open(path, encoding='utf-8') as f:
        return yaml.safe_load(f)


def pick_next(queue, decisions):
    """按 WORKFLOW 第 2 节选下一步：先筛依赖全部满足的项，再按 P0>P1>P2 排序（同级 in_progress 优先，其次保持队列顺序）。

    依赖可取 W-xx（队列项，须 status=done）或 D-xx（决策点，须 status=已决）。
    候选状态为 in_progress / pending / asking；done 与 deferred 不参与。
    返回 (可推进列表, 被阻塞列表)；被阻塞元素为 (工作项, 未满足依赖列表)。
    """
    done = {w['id'] for w in queue if w.get('status') == 'done'}
    decided = {d.get('id'): d.get('status') for d in decisions}
    rank = {'P0': 0, 'P1': 1, 'P2': 2}
    ready, blocked = [], []
    for w in queue:
        if w.get('status') not in ('in_progress', 'pending', 'asking'):
            continue
        unmet = []
        for dep in w.get('depends_on') or []:
            if dep.startswith('D-'):
                if decided.get(dep) != '已决':
                    unmet.append(dep)
            elif dep not in done:
                unmet.append(dep)
        if unmet:
            blocked.append((w, unmet))
        else:
            ready.append(w)
    ready.sort(key=lambda w: (rank.get(w.get('priority'), 9),
                              0 if w.get('status') == 'in_progress' else 1))
    return ready, blocked


def selftest():
    """最小自测：阻塞项不得被选中；可推进项 P0 优先，同级 in_progress 先行。用例镜像当前队列形状。"""
    queue = [
        {'id': 'W-02', 'priority': 'P0', 'status': 'done', 'depends_on': []},
        {'id': 'W-06', 'priority': 'P0', 'status': 'pending', 'depends_on': ['W-04', 'W-12']},
        {'id': 'W-12', 'priority': 'P0', 'status': 'in_progress', 'depends_on': ['W-04', 'W-10']},
        {'id': 'W-04', 'priority': 'P0', 'status': 'done', 'depends_on': []},
        {'id': 'W-10', 'priority': 'P0', 'status': 'done', 'depends_on': ['W-02']},
        {'id': 'W-07', 'priority': 'P1', 'status': 'pending', 'depends_on': ['W-02']},
        {'id': 'W-08', 'priority': 'P0', 'status': 'pending', 'depends_on': ['W-03', 'D-04']},
        {'id': 'W-11', 'priority': 'P0', 'status': 'pending', 'depends_on': ['W-02']},
    ]
    decisions = [{'id': 'D-04', 'status': '待决'}, {'id': 'D-01', 'status': '已决'}]
    ready, blocked = pick_next(queue, decisions)
    assert [w['id'] for w in ready] == ['W-12', 'W-11', 'W-07'], ready
    assert [w['id'] for w, _ in blocked] == ['W-06', 'W-08'], blocked
    assert ready[0]['id'] == 'W-12' and 'W-06' not in [w['id'] for w in ready]
    print('selftest 通过：W-06 因缺 W-12 被阻塞、W-08 因 D-04 待决被阻塞；'
          '可推进顺序 W-12（in_progress，P0）→ W-11（P0）→ W-07（P1）')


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

    nxt, blocked = pick_next(road['queue'], dec)
    print('\n[下一步]')
    if nxt:
        w = nxt[0]
        print('  可推进 %s：%s（%s，第%s轮，%s）'
              % (w['id'], w['title'], w['priority'], w['round'], w['status']))
        if w.get('question_refs'):
            print('  提问前先读 state/questions.yaml 的 %s，并补齐建议 / 理由 / 可行性 / 风险'
                  % ', '.join(w['question_refs']))
        else:
            print('  该项无提问：直接执行；要问的取舍先补进 state/questions.yaml')
        print('  完成后按 WORKFLOW.md 第 4、5 节执行并回写状态')
        if len(nxt) > 1:
            print('  其余可推进：%s' % '，'.join('%s(%s)' % (x['id'], x['priority']) for x in nxt[1:]))
    else:
        print('  队列无可推进项：请把新发现的工作补进 state/roadmap.yaml 后再推进')
    if blocked:
        print('  被依赖阻塞：%s' % '；'.join('%s 待 %s' % (w['id'], ', '.join(u)) for w, u in blocked))
    print()


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        main()
