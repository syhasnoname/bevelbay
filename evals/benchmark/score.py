"""Score schema 1 benchmark records and render a Markdown or JSON report."""
import argparse
from collections import defaultdict
from hashlib import sha256
from html import escape
import json
from pathlib import Path, PureWindowsPath
import re
import sys


GROUP = ('source', 'track', 'suite', 'task_id', 'model', 'effort', 'skill_version',
         'skill_sha256', 'manual', 'independent')
SESSION = ('first_pass', 'repairs', 'choice_ok', 'final_pass')
REQUEST = ('unexpected', 'kept', 'exact')
FIELDS = set(GROUP + SESSION + ('sample_id', 'session_id', 'areas', 'skill_zip', 'evidence', 'steps'))
LABELS = {
    'first_pass': ('First-draft pass rate', '首稿通过率'),
    'repairs': ('Mean repairs', '平均返修次数'),
    'unexpected': ('Unexpected change rate', '非预期修改率'),
    'kept': ('Manual edit retention', '手改保留率'),
    'exact': ('Exact undo rate', '精确撤回成功率'),
    'choice_ok': ('Component and dependency accuracy', '组件与依赖选择正确率'),
    'final_pass': ('Final pass rate (separate)', '结案通过率（单列）'),
}
CHECKS = {
    'first_pass': ('First draft', '首稿'),
    'repairs': ('Repair count', '返修次数'),
    'unexpected': ('Scope', '修改范围'),
    'kept': ('Manual edits', '手改保留'),
    'exact': ('Exact undo', '精确撤回'),
    'choice_ok': ('Components and dependencies', '组件与依赖选择'),
    'final_pass': ('Final result', '结案结果'),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def fields(row, expected):
    require(isinstance(row, dict), 'expected an object')
    diff = expected.symmetric_difference(row)
    require(not diff, 'missing or unexpected fields: ' + ', '.join(sorted(diff)))


def text(value):
    return (isinstance(value, str) and bool(value) and value.strip() == value
            and value.isprintable())


def local(base, name):
    """Resolve portable paths inside the input directory, including symlink targets."""
    require(text(name) and '\\' not in name and not PureWindowsPath(name).anchor
            and '..' not in Path(name).parts, 'expected a relative path inside the input directory')
    try:
        path = (base / name).resolve(strict=True)
        require(path != base and path.is_relative_to(base), 'path leaves the input directory')
        require(path.is_file() or path.is_dir(), 'expected a file or directory')
        return path
    except (OSError, RuntimeError) as error:
        raise ValueError(f'cannot resolve {name}') from error


def file_digest(path):
    h = sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def validate(row, base):
    fields(row, FIELDS)
    for key in ('suite', 'sample_id', 'session_id', 'task_id'):
        require(text(row[key]), key)
    require(row['source'] in ('real', 'synthetic'), 'source')
    require(row['track'] in ('fixed', 'holdout', 'replay'), 'track')
    require(row['manual'] in ('none', 'scripted', 'human', None), 'manual')
    areas = row['areas']
    require(isinstance(areas, list) and areas and all(a in list('ABCDEFG') for a in areas)
            and len(set(areas)) == len(areas), 'areas must be distinct letters A–G')

    replay = row['track'] == 'replay'
    for key in ('model', 'effort', 'skill_version', 'skill_sha256'):
        require(text(row[key]) or (replay and row[key] is None), key)
    digest, archive = row['skill_sha256'], row['skill_zip']
    if digest is not None:
        require(re.fullmatch('[0-9a-f]{64}', digest), 'skill_sha256')
    real = row['source'] == 'real'
    if not real:
        require(archive is None, 'synthetic samples require skill_zip=null')
    elif archive is None:
        require(replay and digest is None, 'missing skill_zip')
    else:
        path = local(base, archive)
        require(path.is_file() and file_digest(path) == digest, 'skill_zip SHA-256 mismatch')

    def evidence(items):
        require(isinstance(items, list) and items and all(text(i) for i in items), 'evidence')
        if real:
            for item in items:
                local(base, item)

    def flag(record, key, allow_na=False):
        value = record[key]
        require(value is None or type(value) is bool or (allow_na and value == 'na'), key)

    evidence(row['evidence'])
    for key in ('first_pass', 'final_pass', 'independent'):
        flag(row, key)
    flag(row, 'choice_ok', allow_na=True)
    require(replay or row['independent'] is True, 'new trials must be independent')
    n = row['repairs']
    require(n is None or (type(n) is int and n >= 0), 'repairs must be a nonnegative integer or null')
    first, final = row['first_pass'], row['final_pass']
    if first is True:
        require(not n and final is not False, 'passing first draft conflicts with repairs or final_pass')
        require(row['choice_ok'] is not False, 'passing first draft conflicts with choice_ok')
    require(not (n == 0 and first is False and final is True), 'recovery without repair')

    require(isinstance(row['steps'], list) and row['steps'], 'steps must be a nonempty array')
    seen, undone = {}, set()
    for i, step in enumerate(row['steps']):
        try:
            require(isinstance(step, dict), 'expected an object')
            undo = step.get('kind') == 'undo'
            fields(step, {'id', 'kind', 'evidence', *REQUEST} | ({'target'} if undo else set()))
            require(text(step['id']) and step['id'] not in seen, 'duplicate or invalid step id')
            require(step['kind'] in ('new', 'change', 'undo'), 'kind')
            evidence(step['evidence'])
            if undo:
                target = step['target']
                require(text(target) and target in seen and seen[target] != 'undo'
                        and target not in undone, 'invalid undo target')
                flag(step, 'exact')
                if step['exact'] is True:
                    undone.add(target)
            else:
                require(step['exact'] == 'na', 'exact must be na outside an undo')
            if i == 0 and first is True:
                require(step['unexpected'] is not True, 'first_pass=true conflicts with unexpected=true')
                require(step['kept'] is not False, 'first_pass=true conflicts with kept=false')
            if step['kind'] == 'new':
                require(i == 0 and step['unexpected'] == step['kept'] == 'na', 'new page')
            else:
                flag(step, 'unexpected')
                flag(step, 'kept', allow_na=True)
            require(row['manual'] != 'none' or step['kept'] == 'na', 'manual=none requires kept=na')
            seen[step['id']] = step['kind']
        except ValueError as error:
            raise ValueError(f'steps[{i}]: {error}') from error


def metric(values):
    known = [v for v in values if v is not None and v != 'na']
    total, n = sum(known), len(known)
    return dict(numerator=total, denominator=n, missing=values.count(None), na=values.count('na'),
                value=total/n if n else None)


def observation(record, keys):
    failed = []
    for key in keys:
        if key == 'repairs':
            continue
        failure_value = key == 'unexpected'
        if record[key] is failure_value:
            failed.append(key)
    return dict(failed=failed, missing=[k for k in keys if record[k] is None],
                na=[k for k in keys if record[k] == 'na'],
                evidence=record['evidence'], **{k: record[k] for k in keys})


def details(row):
    steps = []
    for step in row['steps']:
        item = dict(id=step['id'], kind=step['kind'], **observation(step, REQUEST))
        if 'target' in step:
            item['target'] = step['target']
        steps.append(item)
    return dict(session_id=row['session_id'], sample_id=row['sample_id'], skill_zip=row['skill_zip'],
                steps=steps, **observation(row, SESSION))


def score(data, base):
    fields(data, {'schema', 'samples'})
    require(type(data['schema']) is int and data['schema'] == 1
            and isinstance(data['samples'], list), 'expected schema 1 and a samples array')
    sessions, samples, duplicates = {}, set(), []
    buckets = defaultdict(list)
    for i, row in enumerate(data['samples']):
        try:
            validate(row, base)
            sid = row['session_id']
            sample = row['suite'], row['sample_id']
            if sid in sessions:
                require(sessions[sid] == row, f'conflicting session_id: {sid}')
                duplicates.append(sid)
                continue
            require(sample not in samples, f'reused sample_id: {sample}')
        except ValueError as error:
            raise ValueError(f'samples[{i}]: {error}') from error
        sessions[sid] = row
        samples.add(sample)
        key = tuple(row[k] for k in GROUP)
        isolate = sid if None in key or row['independent'] is not True else None
        buckets[key, tuple(sorted(row['areas'])), isolate].append(row)

    groups = []
    for (key, areas, isolate), rows in buckets.items():
        steps = [s for r in rows for s in r['steps']]
        metrics = {k: metric([r[k] for r in rows]) for k in SESSION}
        metrics.update({k: metric([s[k] for s in steps]) for k in REQUEST})
        groups.append(dict(group=dict(zip(GROUP, key)), areas=list(areas), isolated=isolate,
                           sessions=[r['session_id'] for r in rows], requests=len(steps),
                           metrics=metrics, observations=[details(r) for r in rows]))
    real = [r for r in sessions.values() if r['source'] == 'real']
    return dict(schema=1, rows=len(data['samples']), unique_sessions=len(sessions),
                real_sessions=len(real), real_independent=sum(r['independent'] is True for r in real),
                duplicates=duplicates, groups=groups)


def unique_keys(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), 'duplicate JSON key')
    return obj


def load(path):
    path = path.resolve(strict=True)
    require(path.is_file(), 'expected a JSON file')
    raw = path.read_bytes()
    report = score(json.loads(raw.decode('utf-8'), object_pairs_hook=unique_keys), path.parent)
    report['input_sha256'] = sha256(raw).hexdigest()
    return report


def table(report, lang='en'):
    zh = lang == 'zh-CN'

    def t(en, cn):
        return cn if zh else en

    def cell(value):
        if value is None:
            return t('Unknown', '未知')
        return re.sub(r'([\\|`*_\[\]])', r'\\\1', escape(str(value), quote=False))

    def line(*values):
        return '| ' + ' | '.join(cell(v) for v in values) + ' |'

    def header(*labels):
        return [line(*labels), line(*['---']*len(labels))]

    def checks(keys):
        return t(', ', '、').join(t(*CHECKS[k]) for k in keys) or '—'

    lines = ['# ' + t('BevelBay benchmark', 'BevelBay 评测报告'), '',
             'SHA-256 `' + report['input_sha256'] + '`', '',
             *header(t('Input rows', '输入行数'), t('Unique sessions', '唯一会话'),
                     t('Duplicate rows', '重复行数'), t('Real sessions', '真实会话'),
                     t('Confirmed independent (real)', '已确认独立的真实会话')),
             line(report['rows'], report['unique_sessions'], len(report['duplicates']),
                  report['real_sessions'], report['real_independent'])]
    if report['duplicates']:
        lines.extend(['', t('Duplicate session IDs', '重复会话编号') + ' · ' +
                      ', '.join(map(cell, report['duplicates']))])

    for number, group in enumerate(report['groups'], 1):
        info = group['group']
        lines.extend(['', '## ' + t('Group', '分组') + f" {number} · " + cell(info['task_id']), '',
                      *header(t('Suite', '批次'), t('Source', '来源'), t('Track', '题组'),
                              t('Areas', '覆盖'), t('Sessions', '会话数'), t('Requests', '请求数')),
                      line(info['suite'], info['source'], info['track'], ''.join(group['areas']),
                           len(group['sessions']), group['requests']), '',
                      *header(t('Model', '模型'), t('Effort', '推理档位'), t('Manual edits', '手改方式'),
                              t('Independent', '确认独立'), t('Skill version', 'Skill 版本'), 'Skill SHA-256'),
                      line(info['model'], info['effort'], info['manual'],
                           {True:t('Yes','是'), False:t('No','否'), None:None}[info['independent']],
                           info['skill_version'], info['skill_sha256']), '',
                      *header(t('Metric', '指标'), t('Unit', '计分单位'), t('Numerator', '分子'),
                              t('Measured', '已测分母'), t('Missing', '缺测'),
                              t('N/A', '不适用'), t('Result', '结果'))])
        for key, label in LABELS.items():
            m = group['metrics'][key]
            v = m['value']
            result = '—' if v is None else (f'{v:.2f}' if key == 'repairs' else f'{v:.1%}')
            lines.append(line(t(*label), t('Session', '会话') if key in SESSION else t('Request', '请求'),
                              m['numerator'], m['denominator'], m['missing'], m['na'], result))
        for item in group['observations']:
            lines.extend(['', '### ' + t('Session', '会话') + ' ' + cell(item['session_id']), '',
                          *header(t('Sample', '样本'), t('Repairs', '返修次数'), 'Skill ZIP'),
                          line(item['sample_id'], item['repairs'], item['skill_zip'] or '—'), '',
                          *header(t('Request', '请求'), t('Kind', '类型'), t('Undo target', '撤回目标'),
                                  t('Failed checks', '失败项'), t('Missing checks', '缺测项'),
                                  t('N/A', '不适用'), t('Evidence', '证据'))])
            for record in [item, *item['steps']]:
                lines.append(line(record.get('id', t('Initial task', '初始任务')), record.get('kind', '—'),
                                  record.get('target', '—'), checks(record['failed']),
                                  checks(record['missing']), checks(record['na']), ' · '.join(record['evidence'])))
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('input', type=Path, help='UTF-8 JSON session file')
    output = parser.add_mutually_exclusive_group()
    output.add_argument('--json', action='store_true', help='write a machine-readable report')
    output.add_argument('--lang', choices=('en', 'zh-CN'), default='en', help='Markdown language (default: en)')
    args = parser.parse_args()
    try:
        report = load(args.input)
        result = json.dumps(report, ensure_ascii=False, indent=2) if args.json else table(report, args.lang)
    except (OSError, ValueError, RuntimeError, OverflowError) as error:
        parser.error(str(error))
    sys.stdout.buffer.write((result + '\n').encode('utf-8'))


if __name__ == '__main__':
    main()
