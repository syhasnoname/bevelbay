"""Record a Harbor trial. Build and inspect copies separately, never in the trial folder."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import shutil
from zipfile import ZipFile

from capture import diff, digest, manifest, require, save, tree
from generation import first_request, read
from score import text

HERE = Path(__file__).resolve().parent
TASK = read(HERE/'harbor.json')
RUNS = ('01', '02', '03')
FILES = ('package.json', 'package-lock.json', 'index.html', 'vite.config.js',
         'src/main.jsx', 'src/Pickup.jsx', 'src/host.css', 'src/Pickup.module.css')
INPUTS = ('skill.zip', 'environment.json', 'prefix.txt', 'task.json')


def seed():
    return {name: (HERE/'harbor'/name).read_bytes() for name in FILES}


def inputs(batch):
    files = {name: (batch/name).read_bytes() for name in INPUTS}
    require(files['task.json'] == (HERE/'harbor.json').read_bytes(), 'Task changed')
    require(digest(files['skill.zip']) == TASK['skill_sha256'], 'Wrong Skill version')
    require(tree(batch/'seed') == seed(), 'Host changed')
    files.update({'seed/'+k: v for k, v in seed().items()})
    require(manifest(files).encode() == (batch/'inputs.sha256').read_bytes(), 'Input digest mismatch')
    env = read(batch/'environment.json')
    workers = env['workers']
    require(env['runs'] == list(RUNS) and env['manual'] == 'scripted'
            and isinstance(workers, list) and all(map(text, workers))
            and len(set(workers)) == len(workers) == len(RUNS)
            and all(text(env[k]) for k in ('suite', 'model', 'effort', 'browser', 'tool', 'isolation')),
            'Invalid trial environment')
    prefix = files['prefix.txt'].decode()
    require(prefix.count('{workspace}') == 1, 'Specify the trial folder once')
    with ZipFile(batch/'skill.zip') as z:
        skill = {k: z.read(k) for k in z.namelist()}
    return env, skill, prefix


def initialize(batch, archive, environment, prefix):
    require(digest(archive.read_bytes()) == TASK['skill_sha256'], 'Use the pinned 0.4.0 Skill')
    batch.mkdir(parents=True)
    for name, source in zip(INPUTS, (archive, environment, prefix, HERE/'harbor.json')):
        shutil.copyfile(source, batch/name)
    save(batch/'seed', seed())
    lock = manifest(tree(batch)).encode()
    (batch/'inputs.sha256').write_bytes(lock)
    inputs(batch)
    print('Keep a separate copy of this digest:', digest(lock))


def stages(repair):
    return TASK['stages'][:2] + (['repair'] if repair else []) + TASK['stages'][2:]


def record(batch, run, stage, work, reply=None, correction=None):
    require(run in RUNS, 'Unknown run')
    batch, work = batch.resolve(), work.resolve()
    require(not work.is_relative_to(batch) and not batch.is_relative_to(work), 'Separate work and evidence')
    env, skill, prefix = inputs(batch)
    folder = batch/'runs'/run
    require(not folder.is_symlink() and folder.resolve().is_relative_to(batch), 'Unexpected run folder')
    order = stages(stage == 'repair' or (folder/'repair').exists())
    i = order.index(stage)
    require((i == 0 and not folder.exists()) or
            (i > 0 and folder.is_dir() and {p.name for p in folder.iterdir()} == set(order[:i])),
            'Missing, repeated or out-of-order stage')
    require((stage == 'repair') == bool(correction), 'Only a repair needs a correction prompt')
    request = correction.strip() if correction else TASK['requests'].get(stage)
    require(bool(reply and reply.strip()) == bool(request) and
            (stage != 'repair' or request), 'Record the actual response to each prompt')
    original = TASK['requests']['list']
    prompt = prefix.replace('{workspace}', str(work)) + original
    require(first_request(prompt, prefix, original), 'Use a simple workspace path without spaces')
    if not i:
        require(not work.exists(), 'Use a fresh workspace')
        save(work/'site', seed())
        save(work/'.agents/skills', skill)
    else:
        require((folder/'start/prompt.txt').read_text(encoding='utf8') == prompt, 'Workspace changed')
    require(not (work/'.agents').is_symlink(), 'Unexpected link at installation root')
    installed = tree(work/'.agents/skills')
    current = tree(work/'site')
    prev = folder/order[i-1] if i else None
    before = tree(prev/'site') if prev else seed()
    if not i:
        require(current == before and installed == skill, 'Invalid initial state')
    if stage in TASK['manual']:
        from harbor_rules import manual
        require(current == before and installed == skill, 'Unexpected edit before intervention')
        current = manual(before, stage)
        for name, content in current.items():
            if content != before[name]:
                (work/'site'/name).write_bytes(content)
    dest = folder/stage
    shutil.copytree(work/'site', dest/'site')
    require(tree(dest/'site') == current, 'Copy changed')
    for name, data in [('site.sha256', manifest(current)), ('skill.sha256', manifest(installed)),
                       ('changes.diff', diff(before, current))]:
        (dest/name).write_bytes(data.encode())
    if not i:
        (dest/'prompt.txt').write_bytes(prompt.encode())
    entry = dict(run=run, worker=env['workers'][RUNS.index(run)], stage=stage,
                 at=datetime.now(timezone.utc).isoformat(),
                 request=prompt if stage == 'list' else request, response=reply or '',
                 inputs=digest((batch/'inputs.sha256').read_bytes()),
                 previous=digest((prev/'entry.json').read_bytes()) if prev else None,
                 site=digest(manifest(current).encode()), skill=digest(manifest(installed).encode()))
    (dest/'entry.json').write_bytes((json.dumps(entry, ensure_ascii=False, indent=2)+'\n').encode())
    print(run, stage, 'installation unchanged:', installed == skill, 'entry:', digest((dest/'entry.json').read_bytes()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    init = commands.add_parser('init')
    for key in ('batch', 'archive', 'environment', 'prefix'):
        init.add_argument(key, type=Path)
    capture = commands.add_parser('record')
    capture.add_argument('batch', type=Path)
    capture.add_argument('run', choices=RUNS)
    capture.add_argument('stage', choices=stages(True))
    capture.add_argument('work', type=Path)
    capture.add_argument('--reply', type=Path)
    capture.add_argument('--correction', type=Path)
    args = vars(parser.parse_args())
    try:
        if args.pop('command') == 'init':
            initialize(**args)
        else:
            for key in ('reply', 'correction'):
                if args[key]:
                    args[key] = args[key].read_text(encoding='utf8')
            record(**args)
    except (ValueError, OSError, KeyError, TypeError) as exc:
        parser.exit(1, f'FAIL: {exc}\n')
