"""Validate a reviewed batch of standalone apps and emit schema 1 on stdout."""
import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath, PureWindowsPath
import re
from zipfile import BadZipFile, ZipFile

from score import fields, file_digest, local, require, score, text, unique_keys


TASK_FILE = Path(__file__).with_name('generation.json')
INPUTS = ('task.json', 'skill.zip', 'prefix.txt', 'environment.json')
RUNS = ['01', '02', '03']


def read(path):
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique_keys)


def manifest(hashes):
    return ''.join(f'{hashes[k]}  {k}\n' for k in sorted(hashes)).encode('utf-8')


def children(folder):
    require(folder.is_dir() and not folder.is_symlink(), f'Invalid directory {folder}')
    items = list(folder.iterdir())
    for item in items:
        require(not item.is_symlink() and (item.is_file() or item.is_dir()), f'Invalid path {item}')
    return {item.name for item in items}


def site_hashes(folder):
    result = {}
    for name in children(folder):
        path = folder / name
        require(text(name) and '\\' not in name, f'Invalid filename {name!r}')
        if path.is_dir():
            result.update({f'{name}/{k}': v for k, v in site_hashes(path).items()})
        else:
            result[name] = file_digest(path)
    return result


def verify_inputs(batch):
    for name in (*INPUTS, 'inputs.sha256'):
        path = batch / name
        require(path.is_file() and not path.is_symlink(), f'Invalid input {name}')
    expected = manifest({k: file_digest(batch / k) for k in INPUTS})
    lines = (batch / 'inputs.sha256').read_bytes().splitlines(keepends=True)
    require(sorted(lines) == sorted(expected.splitlines(keepends=True)), 'Inputs changed')
    require((batch / 'task.json').read_bytes() == TASK_FILE.read_bytes(), 'Task changed')
    spec, env = read(TASK_FILE), read(batch / 'environment.json')
    require(file_digest(batch / 'skill.zip') == spec['skill_sha256'], 'Unexpected Skill ZIP')
    prefix = (batch / 'prefix.txt').read_bytes().decode('utf-8')
    require(prefix.strip() and prefix.count('{workspace}') <= 1, 'Invalid prefix')
    require(all(text(env[k]) for k in ('suite', 'model', 'effort', 'tool', 'isolation', 'browser')),
            'Incomplete environment')
    require(env['tasks'] == list(spec['tasks']) and env['runs'] == RUNS
            and len(RUNS) == spec['replicates'] and env['manual'] == 'none'
            and env['languages'] == ['en', 'zh-CN'] and env['widths'] == [1180, 320]
            and type(env['max_repairs']) is int and env['max_repairs'] == spec['max_repairs'] == 1,
            'Environment does not match the fixed protocol')
    with ZipFile(batch / 'skill.zip') as archive:
        files = {item.filename: sha256(archive.read(item)).hexdigest()
                 for item in archive.infolist() if not item.is_dir()}
    return spec, env, manifest(files), prefix


def first_request(request, prefix, prompt):
    """Allow one unquoted workspace path. Everything around it must match literally."""
    head, marker, tail = prefix.partition('{workspace}')
    if not marker:
        return request == prefix + prompt
    end = tail + prompt
    if not request.startswith(head) or not request.endswith(end):
        return False
    value = request[len(head):-len(end)]
    path = PurePosixPath(value) if value.startswith('/') else PureWindowsPath(value)
    return (path.is_absolute() and len(path.parts) > 1 and '..' not in path.parts
            and re.fullmatch(r'(?:[a-zA-Z]:)?[\w./\\@+~%-]+', value) is not None)


def check_install(path, expected):
    """A different, well-formed installation is a failed delivery. A bad record stops conversion."""
    raw = path.read_bytes()
    if raw == expected:
        return True
    hashes = {}
    for line in raw.decode('utf-8').splitlines():
        digest, _, name = line.partition('  ')
        require(re.fullmatch('[0-9a-f]{64}', digest) and text(name) and name not in hashes
                and not name.startswith('/') and '\\' not in name and '..' not in Path(name).parts,
                'Invalid installation manifest')
        hashes[name] = digest
    require(hashes and raw == manifest(hashes), 'Invalid installation manifest')
    return False


def verdict(batch, review, checks, digest):
    fields(review, {'entry_sha256', 'choice_ok', 'checks', 'visual', 'evidence'})
    require(review['entry_sha256'] == digest, 'Review does not match entry')
    fields(review['checks'], set(checks))
    flags = [review['choice_ok'], *review['checks'].values(), review['visual']]
    require(all(type(flag) is bool for flag in flags), 'Expected boolean verdicts')
    paths = review['evidence']
    require(isinstance(paths, list) and paths, 'Missing review evidence')
    for name in paths:
        path = local(batch, name)
        require(path != batch / 'session.json' and
                (any(path.iterdir()) if path.is_dir() else path.stat().st_size > 0),
                f'Invalid review evidence {name}')
    return all(flags)


def sample(batch, spec, env, installed, prefix, task, run):
    question = spec['tasks'][task]
    root = f'runs/{task}/{run}'
    folder = batch / root
    items = children(folder)
    require('review.json' in items, 'Missing review.json')
    review = read(folder / 'review.json')
    fields(review, {'source', 'independent', 'first', 'repair'})
    require(review['source'] == 'real' and review['independent'] is True, 'Unconfirmed session')
    stages = ['start', 'first'] + (['repair'] if review['repair'] is not None else [])
    require({k for k in items if (folder / k).is_dir()} == set(stages), 'Unexpected or missing stages')
    require('correction.txt' not in items or 'repair' in stages, 'Missing repair after correction')
    worker = previous = last_time = None
    results, evidence = {}, []
    for stage in stages:
        dest = folder / stage
        require({'entry.json', 'site', 'site.sha256', 'skill.sha256'} <= children(dest),
                f'{stage}: missing snapshot')
        entry = read(dest / 'entry.json')
        fields(entry, {'task', 'run', 'worker', 'stage', 'previous', 'at', 'request', 'response'})
        if stage == 'start':
            worker = entry['worker']
        require(text(worker) and (entry['task'], entry['run'], entry['stage'], entry['worker'],
                entry['previous']) == (task, run, stage, worker, previous), f'{stage}: broken entry chain')
        current = datetime.fromisoformat(entry['at'].replace('Z', '+00:00'))
        require(current.tzinfo and (last_time is None or last_time <= current), f'{stage}: invalid time')
        previous, last_time = file_digest(dest / 'entry.json'), current
        files = site_hashes(dest / 'site')
        require(manifest(files) == (dest / 'site.sha256').read_bytes(), f'{stage}: site changed')
        try:
            unchanged = check_install(dest / 'skill.sha256', installed)
        except ValueError as error:
            raise ValueError(f'{stage}: {error}') from error
        evidence.extend(f'{root}/{stage}/{k}' for k in ('entry.json', 'site', 'site.sha256', 'skill.sha256'))
        request, response = entry['request'], entry['response']
        if stage == 'start':
            require(request is None and response in ('', None) and not any((dest / 'site').iterdir()) and unchanged,
                    'Invalid starting point')
            continue
        require(isinstance(request, str) and request.strip() and isinstance(response, str)
                and response.strip(), f'{stage}: missing request or reply')
        if stage == 'first':
            require(first_request(request, prefix, question['prompt']), 'First prompt changed')
        else:
            require(not results['first'], 'Repair after a passing draft')
            if 'correction.txt' in items:
                require(request == (folder / 'correction.txt').read_text(encoding='utf-8').strip(),
                        'Correction changed')
        try:
            passed = verdict(batch, review[stage], question['checks'], previous)
        except ValueError as error:
            raise ValueError(f'{stage}: {error}') from error
        results[stage] = passed and unchanged and (dest / 'site/index.html').is_file()
        evidence.extend(review[stage]['evidence'])
    step = dict(id='first', kind='new', unexpected='na', kept='na', exact='na', evidence=evidence)
    return dict(source='real', track='fixed', suite=env['suite'], task_id=task, areas=question['areas'],
                sample_id=f'{task}/{run}', session_id=f"{env['suite']}/{worker}", independent=True,
                model=env['model'], effort=env['effort'], manual=env['manual'],
                skill_version=spec['skill_version'], skill_sha256=spec['skill_sha256'], skill_zip='skill.zip',
                evidence=['inputs.sha256', 'task.json', 'prefix.txt', 'environment.json', f'{root}/review.json'],
                first_pass=results['first'], repairs=int('repair' in results),
                final_pass=results.get('repair', results['first']), choice_ok=review['first']['choice_ok'],
                steps=[step])


def convert(batch):
    batch = batch.resolve(strict=True)
    spec, env, installed, prefix = verify_inputs(batch)
    require(children(batch / 'runs') == set(spec['tasks']), 'Unexpected task set')
    samples = []
    for task in spec['tasks']:
        require(children(batch / 'runs' / task) == set(RUNS), f'{task}: expected runs {RUNS}')
        for run in RUNS:
            try:
                samples.append(sample(batch, spec, env, installed, prefix, task, run))
            except (ValueError, OSError, TypeError, KeyError, AttributeError) as error:
                raise ValueError(f'{task}/{run}: {error}') from error
    data = dict(schema=1, samples=samples)
    score(data, batch)
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch', type=Path)
    try:
        print(json.dumps(convert(parser.parse_args().batch), ensure_ascii=False, indent=2))
    except (ValueError, OSError, TypeError, KeyError, AttributeError, BadZipFile) as error:
        parser.error(str(error))
