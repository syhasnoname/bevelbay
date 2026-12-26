"""Compare two reviewed, matched batches of single local edits, task by task."""
import argparse
import json
from pathlib import Path
import sys

import score
from holdout import RUNS, check, read


def index(data, base, plan, side, tasks, seen):
    score.score(data, base)
    rows = {}
    for row in data['samples']:
        session = row['session_id']
        check(session not in seen)
        seen.add(session)
        task = tasks[row['task_id']]
        check(row['source'] == 'real' and row['independent'] is True and row['manual'] == 'none')
        check(row['suite'] == plan['suite'] and row['model'] == plan['model'])
        check(row['track'] == task['track'] and row['effort'] == task['effort'])
        check(sorted(row['areas']) == sorted(task['areas']))
        check(all(row[key] == plan[side][key] for key in ('skill_version', 'skill_sha256')))
        conditions = score.local(base, row['evidence'][0])
        check(conditions.is_file() and conditions.stat().st_size > 0)
        check(score.file_digest(conditions) == task['conditions_sha256'])
        check(len(row['steps']) == 1)
        step = row['steps'][0]
        check(step['id'] == 'first' and step['kind'] == 'change' and step['kept'] == 'na')
        check(all(type(row[k]) is bool for k in ('first_pass', 'choice_ok', 'final_pass')))
        check(type(step['unexpected']) is bool and row['repairs'] in (0, 1))
        check(not (row['first_pass'] and step['unexpected']))
        sample = row['sample_id']
        check(sample in [task['id'] + '/' + run for run in RUNS] and sample not in rows)
        rows[sample] = row
    check(len(rows) == len(tasks) * len(RUNS))
    return rows


def counts(rows):
    return dict(first_pass=sum(r['first_pass'] for r in rows),
                choice_ok=sum(r['choice_ok'] for r in rows),
                unexpected=sum(r['steps'][0]['unexpected'] for r in rows),
                repairs=sum(r['repairs'] for r in rows), final_pass=sum(r['final_pass'] for r in rows))


def compare(plan, baseline, candidate):
    """The two session files may have separate evidence roots."""
    check(plan['runs'] == RUNS and type(plan['max_repairs']) is int and plan['max_repairs'] == 1)
    check(plan['baseline']['skill_sha256'] != plan['candidate']['skill_sha256'])
    check(isinstance(plan['tasks'], list) and plan['tasks'])
    tasks = {}
    for task in plan['tasks']:
        check(score.text(task['id']) and task['id'] not in tasks)
        check(task['track'] in ('fixed', 'holdout') and isinstance(task['areas'], list))
        tasks[task['id']] = task
    seen = set()
    before = index(*baseline, plan, 'baseline', tasks, seen)
    after = index(*candidate, plan, 'candidate', tasks, seen)
    result = []
    for i, task in enumerate(tasks.values(), 1):
        keys = [task['id'] + '/' + run for run in RUNS]
        old = [before[k] for k in keys]
        new = [after[k] for k in keys]
        pairs = []
        for run, left, right in zip(RUNS, old, new):
            a, b = left['first_pass'], right['first_pass']
            outcome = ('both_pass' if a else 'both_fail') if a == b else ('improved' if b else 'regressed')
            pairs.append(dict(run=run, baseline=a, candidate=b, outcome=outcome))
        totals = {k: sum(p['outcome'] == k for p in pairs)
                  for k in ('improved', 'regressed', 'both_pass', 'both_fail')}
        result.append(dict(task=i, track=task['track'], areas=task['areas'], pairs=pairs,
                           counts=totals, baseline=counts(old), candidate=counts(new)))
    return {'tasks': result}


def table(report, lang):
    zh = lang == 'zh-CN'
    results = dict(improved='改善', regressed='退步', both_pass='均通过', both_fail='均失败') if zh else dict(
        improved='Improved', regressed='Regressed', both_pass='Both passed', both_fail='Both failed')
    labels = ('首稿通过', '选件正确', '非预期修改', '返修次数', '结案通过') if zh else (
        'First drafts passed', 'Correct choices', 'Unexpected changes', 'Repairs', 'Final passes')
    lines = []
    for task in report['tasks']:
        track = task['track']
        if zh:
            track = '固定题' if track == 'fixed' else '留出题'
        title = '题目' if zh else 'Task'
        lines += [f"## {title} {task['task']} · {track} · {'+'.join(task['areas'])}", '',
                  '| 试次 | 旧版首稿 | 新版首稿 | 对照 |' if zh else
                  '| Run | Baseline draft | Candidate draft | Outcome |', '| --- | --- | --- | --- |']
        status = ('失败', '通过') if zh else ('Fail', 'Pass')
        for p in task['pairs']:
            lines.append(f"| {p['run']} | {status[p['baseline']]} | {status[p['candidate']]} | {results[p['outcome']]} |")
        lines += ['', ' · '.join(f'{results[k]} {n}' for k, n in task['counts'].items()), '',
                  '| 三次试用 | 旧版 | 新版 |' if zh else '| Three trials | Baseline | Candidate |',
                  '| --- | ---: | ---: |']
        for label, key in zip(labels, task['baseline']):
            suffix = '' if key == 'repairs' else '/3'
            lines.append(f"| {label} | {task['baseline'][key]}{suffix} | {task['candidate'][key]}{suffix} |")
        lines.append('')
    return '\n'.join(lines).rstrip()


class Parser(argparse.ArgumentParser):
    def error(self, message):
        self.exit(2, 'Usage: paired.py PLAN BASELINE CANDIDATE [--lang en | --lang zh-CN | --json]\n')


def main():
    parser = Parser(prog='paired.py', description=__doc__, allow_abbrev=False)
    for name in ('plan', 'baseline', 'candidate'):
        parser.add_argument(name, type=Path)
    output = parser.add_mutually_exclusive_group()
    output.add_argument('--lang', choices=['en', 'zh-CN'], default='en')
    output.add_argument('--json', action='store_true')
    args = parser.parse_args()
    try:
        inputs = [(read(p), p.resolve(strict=True).parent) for p in (args.baseline, args.candidate)]
        report = compare(read(args.plan), *inputs)
        result = json.dumps(report, indent=2) if args.json else table(report, args.lang)
    except Exception:
        parser.exit(1, '配对核对失败。请在本地检查两组记录及条件摘要。\n' if args.lang == 'zh-CN'
                    else 'Pair validation failed. Check both batches and condition digests locally.\n')
    sys.stdout.buffer.write((result + '\n').encode('utf-8'))


if __name__ == '__main__':
    main()
