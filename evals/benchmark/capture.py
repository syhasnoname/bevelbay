"""Record the mail filter task outside the assistant's working directory."""
import argparse
from datetime import datetime, timezone
from difflib import unified_diff
from hashlib import sha256
import json
from pathlib import Path
import shutil
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
TASK = json.loads((HERE/'mail.json').read_text(encoding='utf8'))
FILES = ['examples/mail-search.' + ext for ext in ('css','html','js')] + [
    'components/list.js', 'locales/language.js', 'themes/teal98/theme.css',
    'themes/teal98/tools.css', 'themes/teal98/collections.css']


def require(test, reason):
    if not test:
        raise ValueError(reason)


def digest(data):
    return sha256(data).hexdigest()


def tree(folder):
    require(folder.is_dir() and not folder.is_symlink(), f'Invalid folder {folder}')
    result = {}
    for path in sorted(folder.rglob('*')):
        require(not path.is_symlink(), f'Unexpected link {path}')
        if path.is_file():
            result[path.relative_to(folder).as_posix()] = path.read_bytes()
    return result


def manifest(data):
    return ''.join(f'{digest(data[k])}  {k}\n' for k in sorted(data))


def save(folder, files):
    folder.mkdir(parents=True)
    for name, data in files.items():
        path = folder/name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def package(archive):
    require(digest(archive.read_bytes()) == TASK['skill_sha256'], 'Unexpected Skill ZIP')
    with ZipFile(archive) as z:
        return {name: z.read(name) for name in z.namelist()}


def seed(skill):
    site = {p:skill['bevelbay/assets/'+p] for p in FILES}
    name = 'examples/mail-search.html'
    site[name] = site[name].replace(b'class="rui-btn" id="clear"', b'class="pier-action" id="clear"')
    return site


def initialize(batch, archive, environment, prefix):
    skill = package(archive)
    env = json.loads(environment.read_bytes())
    require(env['runs']==['01','02','03'] and len(env['workers'])==len(set(env['workers']))==3,
            'Choose three distinct workers')
    require(env['manual']=='scripted' and all(env[k] for k in ('suite','model','effort','browser')),
            'Incomplete environment')
    require(prefix.read_text(encoding='utf8').count('{workspace}')==1, 'Use one workspace placeholder')
    batch.mkdir(parents=True)
    for path, name in [(archive,'skill.zip'), (environment,'environment.json'),
                       (prefix,'prefix.txt'), (HERE/'mail.json','task.json')]:
        shutil.copyfile(path, batch/name)
    save(batch/'seed', seed(skill))
    (batch/'inputs.sha256').write_text(manifest(tree(batch)), encoding='utf8')


def verify_inputs(batch):
    skill = package(batch/'skill.zip')
    require(json.loads((batch/'task.json').read_bytes()) == TASK, 'Task changed')
    require(tree(batch/'seed') == seed(skill), 'Seed changed')
    files = {k:(batch/k).read_bytes() for k in ['skill.zip','environment.json','task.json','prefix.txt']}
    files.update({'seed/'+k:v for k,v in seed(skill).items()})
    require(manifest(files) == (batch/'inputs.sha256').read_text(), 'Inputs changed')
    return skill


def intervene(site, stage):
    result = site.copy()
    for name, old, new in TASK['manual'][stage]:
        require(result[name].count(old.encode()) == 1, f'Cannot apply {stage} in {name}')
        result[name] = result[name].replace(old.encode(), new.encode())
    return result


def diff(before, after):
    def lines(data):
        return data.decode('utf8',errors='replace').splitlines(keepends=True)
    return ''.join(line for k in sorted(before.keys() | after.keys())
                   for line in unified_diff(lines(before.get(k,b'')), lines(after.get(k,b'')), 'a/'+k,'b/'+k))


def capture(batch, run, work, stage, response):
    require(run in ('01','02','03'), 'Use run 01, 02 or 03')
    batch, work = batch.resolve(), work.resolve()
    require(not work.is_relative_to(batch) and not batch.is_relative_to(work), 'Separate work and evidence')
    expected = verify_inputs(batch)
    env = json.loads((batch/'environment.json').read_bytes())
    worker = env['workers'][env['runs'].index(run)]
    folder = batch/'runs'/run
    steps = TASK['stages']
    i = steps.index(stage)
    dest = folder/stage
    require(not dest.exists(), f'{stage} already recorded')
    require(not folder.exists() or {p.name for p in folder.iterdir()} == set(steps[:i]), 'Wrong stage order')
    require(not folder.is_symlink(), 'Linked recording folder')
    if stage == 'start' and not work.exists():
        save(work/'site', seed(expected))
        save(work/'.agents/skills', expected)
    require(not (work/'.agents').is_symlink(), 'Linked installation')
    skill = tree(work/'.agents/skills')
    site = tree(work/'site')
    before = seed(expected) if not i else tree(folder/steps[i-1]/'site')
    previous = digest((folder/steps[i-1]/'entry.json').read_bytes()) if i else None
    if not i:
        require(before == site and skill == expected, 'Invalid starting point')
    prompt = TASK['requests'].get(stage)
    require(bool(response.strip()) == bool(prompt), 'Record a handoff for every assistant request only')
    if stage in TASK['manual']:
        require(before == site and skill == expected, 'Unexpected edit before intervention')
        site = intervene(site, stage)
        for name in site:
            if site[name] != before[name]:
                (work/'site'/name).write_bytes(site[name])
        require(site == tree(work/'site'), 'Failed to apply intervention')
    if stage == 'style':
        prompt = (batch/'prefix.txt').read_text(encoding='utf8').format(workspace=work) + prompt
    shutil.copytree(work/'site', dest/'site')
    require(tree(dest/'site') == site, 'Files changed during capture')
    (dest/'skill.sha256').write_text(manifest(skill),encoding='utf8')
    (dest/'site.sha256').write_text(manifest(site),encoding='utf8')
    (dest/'changes.diff').write_text(diff(before,site),encoding='utf8')
    entry = dict(run=run, worker=worker, stage=stage, sequence=i, previous=previous,
                 at=datetime.now(timezone.utc).isoformat(), request=prompt, response=response,
                 inputs=digest((batch/'inputs.sha256').read_bytes()),
                 skill=digest(manifest(skill).encode()), site=digest(manifest(site).encode()))
    (dest/'entry.json').write_text(json.dumps(entry,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(run, stage, 'skill unchanged:', skill == expected, 'changed paths:',
          sorted(k for k in before.keys()|site.keys() if before.get(k)!=site.get(k)))


def attest(batch, source, operator, confirm):
    """Only the operator can attest the session history. Keep the original entries."""
    require(confirm and operator.strip(), 'Review isolation, turns and repairs before confirming')
    verify_inputs(batch)
    env = json.loads((batch/'environment.json').read_bytes())
    review = dict(source=source, independent=True, workers=env['workers'], repairs=[0,0,0],
                  operator=operator, final_entries={
                      run:digest((batch/'runs'/run/'undo-copy'/'entry.json').read_bytes())
                      for run in env['runs']})
    with (batch/'review.json').open('x',encoding='utf8') as out:
        print(json.dumps(review,indent=2,ensure_ascii=False),file=out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action',required=True)
    init = sub.add_parser('init')
    for name in ['batch','archive','environment','prefix']:
        init.add_argument(name,type=Path)
    record = sub.add_parser('record')
    record.add_argument('batch',type=Path)
    record.add_argument('run')
    record.add_argument('work',type=Path)
    record.add_argument('stage',choices=TASK['stages'])
    record.add_argument('--response',default='')
    review = sub.add_parser('review')
    review.add_argument('batch',type=Path)
    review.add_argument('--source',choices=['real','synthetic'],required=True)
    review.add_argument('--operator',required=True)
    review.add_argument('--confirm-independent-no-repairs',action='store_true',dest='confirm')
    args = vars(parser.parse_args())
    try:
        action = args.pop('action')
        {'init': initialize, 'record': capture, 'review': attest}[action](**args)
    except (ValueError, OSError, KeyError) as error:
        parser.error(str(error))
