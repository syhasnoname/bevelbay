"""Check a private holdout batch and emit per-task counts without identifiers."""
import argparse
import json
from pathlib import Path
import sys

import score


RUNS = ['01', '02', '03']
SETTINGS = ('suite', 'model', 'skill_version', 'skill_sha256', 'track')
METRIC_FIELDS = ('numerator', 'denominator', 'missing', 'na', 'value')


def check(condition):
    if not condition:
        raise ValueError('Invalid holdout batch')


def requests(task):
    """Keep the business requests in their frozen order."""
    stages = task['steps']
    check(isinstance(stages, list) and stages and all(score.text(s) for s in stages))
    check(len(set(stages)) == len(stages))
    if stages[0] == 'start':
        stages = stages[1:]
    ids = []
    for i, stage in enumerate(stages):
        if stage in ('manual1', 'manual2'):
            check(task['manual'] != 'none' and (stage == 'manual1' or 'manual1' in stages[:i]))
            continue
        check(stage in ('first', 'second', 'undo-first', 'undo-second'))
        if stage.startswith('undo-'):
            check(stage[5:] in ids)
        ids.append(stage)
    check(ids and ids[0] == 'first')
    return ids


def validate_task(task, samples):
    check(task['manual'] in ('none', 'scripted', 'human') and score.text(task['effort']))
    check(isinstance(task['areas'], list) and task['areas'])
    ids = requests(task)
    expected = {task['id'] + '/' + run for run in RUNS}
    check(len(samples) == len(expected) and {r['sample_id'] for r in samples} == expected)
    for row in samples:
        check(row['manual'] == task['manual'] and row['effort'] == task['effort'])
        check(sorted(row['areas']) == sorted(task['areas']))
        check([step['id'] for step in row['steps']] == ids)
        for step in row['steps']:
            name = step['id']
            if name.startswith('undo-'):
                check(step['kind'] == 'undo' and step['target'] == name[5:])
            elif name == 'first' and 'A' in task['areas']:
                check(step['kind'] == 'new')
            else:
                check(step['kind'] == 'change')


def public_counts(metrics):
    """Only numeric fields from the shared scorer cross the output boundary."""
    result = {}
    for key in score.LABELS:
        counts = {field: metrics[key][field] for field in METRIC_FIELDS}
        if key == 'repairs':
            failed = None
        elif key == 'unexpected':
            failed = counts['numerator']
        else:
            failed = counts['denominator'] - counts['numerator']
        result[key] = dict(counts, failed=failed)
    return result


def summarize(plan, data, base):
    check(plan['track'] == 'holdout' and plan['runs'] == RUNS)
    check(type(plan['max_repairs']) is int and plan['max_repairs'] == 1)
    check(isinstance(plan['tasks'], list) and plan['tasks'])
    tasks = {}
    for task in plan['tasks']:
        key = task['id']
        check(score.text(key) and key not in tasks)
        tasks[key] = task
    rows = {key: [] for key in tasks}
    check(isinstance(data['samples'], list) and len(data['samples']) == len(tasks) * len(RUNS))
    for row in data['samples']:
        check(row['source'] == 'real' and row['independent'] is True)
        check(all(row[key] == plan[key] for key in SETTINGS))
        check(row['repairs'] is None or row['repairs'] in (0, 1))
        check(row['task_id'] in tasks)
        rows[row['task_id']].append(row)
    for key, task in tasks.items():
        validate_task(task, rows[key])

    # Validate schema 1, archives, evidence and identity across the entire batch.
    report = score.score(data, base)
    check(not report['duplicates'] and len(report['groups']) == len(tasks))
    groups = {g['group']['task_id']: g for g in report['groups']}
    output = []
    for number, key in enumerate(tasks, 1):
        group = groups[key]
        output.append(dict(task=f'Task {number}', areas=group['areas'], sessions=len(group['sessions']),
                           requests=group['requests'], metrics=public_counts(group['metrics'])))
    return {'tasks': output}


def table(report, lang):
    zh = lang == 'zh-CN'
    lines = []
    for i, item in enumerate(report['tasks'], 1):
        areas = '+'.join(item['areas'])
        sessions, count = item['sessions'], item['requests']
        lines.extend([f'## 题目 {i} · {areas} · {sessions} 个会话 · {count} 次请求' if zh else
                      f'## Task {i} · {areas} · {sessions} sessions · {count} requests', '',
                      '| 指标 | 分子 | 已测分母 | 失败 | 缺测 | 不适用 | 结果 |' if zh else
                      '| Metric | Numerator | Measured | Failed | Missing | N/A | Result |',
                      '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'])
        for key, labels in score.LABELS.items():
            m = item['metrics'][key]
            value = m['value']
            result = '—' if value is None else (f'{value:.2f}' if key == 'repairs' else f'{value:.1%}')
            failed = '—' if m['failed'] is None else m['failed']
            lines.append(f"| {labels[zh]} | {m['numerator']} | {m['denominator']} | {failed} | "
                         f"{m['missing']} | {m['na']} | {result} |")
        lines.append('')
    return '\n'.join(lines).rstrip()


def read(path):
    def invalid_number(_):
        raise ValueError('Invalid JSON number')

    return json.loads(path.read_bytes().decode('utf-8'), object_pairs_hook=score.unique_keys,
                      parse_constant=invalid_number)


class Parser(argparse.ArgumentParser):
    def error(self, message):
        # Default argparse errors can include arbitrary arguments and paths.
        self.exit(2, 'Usage: holdout.py PLAN.json SESSION.json [--lang en | --lang zh-CN | --json]\n')


def main():
    parser = Parser(prog='holdout.py', description=__doc__, allow_abbrev=False)
    parser.add_argument('plan', type=Path)
    parser.add_argument('session', type=Path)
    output = parser.add_mutually_exclusive_group()
    output.add_argument('--lang', choices=['en', 'zh-CN'], default='en')
    output.add_argument('--json', action='store_true')
    args = parser.parse_args()
    try:
        session = args.session.resolve(strict=True)
        report = summarize(read(args.plan), read(session), session.parent)
        result = json.dumps(report, indent=2) if args.json else table(report, args.lang)
    except Exception:
        # Never forward input-dependent exception messages from JSON, paths or score.py.
        parser.exit(1, '留出题批次核对失败。请在本地核查计划、记录和证据。\n' if args.lang == 'zh-CN'
                    else 'Holdout validation failed. Check the private plan, records and evidence.\n')
    sys.stdout.buffer.write((result + '\n').encode('utf-8'))


if __name__ == '__main__':
    main()
