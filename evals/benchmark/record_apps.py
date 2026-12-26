"""Prepare and capture the two fixed tasks. This tool never runs the generated code."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import shutil
import sys
from zipfile import ZipFile

from generation import INPUTS, RUNS, TASK_FILE, file_digest, first_request, manifest, read, require, site_hashes, verify_inputs


def workspace_hash(work):
    return sha256(str(work).encode()).hexdigest()


def initialize(batch, archive, environment, prefix):
    require(file_digest(archive) == read(TASK_FILE)['skill_sha256'], 'Use the pinned 0.4.0 Skill ZIP')
    batch.mkdir(parents=True)
    for item, name in zip((TASK_FILE, archive, prefix, environment), INPUTS):
        shutil.copyfile(item,batch/name)
    (batch/'inputs.sha256').write_bytes(manifest({name:file_digest(batch/name) for name in INPUTS}))
    verify_inputs(batch)
    print('Inputs frozen. Store this digest separately:', file_digest(batch/'inputs.sha256'))


def record(batch, task, run, stage, work, reply=None, correction=None):
    batch, work = batch.resolve(), work.resolve()
    require(not work.is_relative_to(batch) and not batch.is_relative_to(work), 'Use separate folders')
    spec, _, original, prefix = verify_inputs(batch)
    require(task in spec['tasks'] and run in RUNS, 'Unknown task or run')
    folder = batch/'runs'/task/run
    dest = folder/stage
    require(not dest.exists() and not dest.is_symlink(), 'Snapshot already exists')
    require(dest.resolve().is_relative_to(batch), 'Invalid snapshot path')
    require((stage=='repair')==(correction is not None), 'Only repairs need a correction prompt')
    require((stage=='start')==(reply is None), 'Save the actual reply after each submission')
    worker = task+run
    predecessor = {'start':None,'first':'start','repair':'first'}[stage]
    previous = file_digest(folder/predecessor/'entry.json') if predecessor else None
    prompt = prefix.replace('{workspace}',str(work)) + spec['tasks'][task]['prompt']
    require(first_request(prompt,prefix,spec['tasks'][task]['prompt']),
            'Use an absolute workspace path without spaces or punctuation in the prompt')
    if stage=='start':
        require(not folder.exists(),'Choose a fresh run')
        work.mkdir(parents=True)
        (work/'site').mkdir()
        with ZipFile(batch/'skill.zip') as archive:
            archive.extractall(work/'.agents/skills')
    else:
        require((folder/'workspace.sha256').read_text().strip()==workspace_hash(work),
                'Use the same workspace as the start stage')
        require(read(folder/'start'/'entry.json')['worker']==worker, 'Wrong session')
        require((folder/'prompt.txt').read_text(encoding='utf8')==prompt, 'Prompt or work path changed')
    if stage=='repair':
        prompt = correction.read_text(encoding='utf8').strip()
        require(prompt, 'Empty correction')
    response = reply.read_text(encoding='utf8').strip() if reply else ''
    require(stage=='start' or response,'Empty handoff')
    require(not (work/'.agents').is_symlink(), 'Unexpected link at installation root')
    site = site_hashes(work/'site')
    installed = manifest(site_hashes(work/'.agents/skills'))
    if stage=='start':
        require(not site and installed==original, 'Invalid starting state')
    entry = dict(task=task,run=run,worker=worker,stage=stage,previous=previous,
                 at=datetime.now(timezone.utc).isoformat(),
                 request=prompt if predecessor else None,response=response)
    shutil.copytree(work/'site',dest/'site')
    require(site==site_hashes(dest/'site'), 'Files changed during capture')
    (dest/'site.sha256').write_bytes(manifest(site))
    (dest/'skill.sha256').write_bytes(installed)
    (dest/'entry.json').write_bytes((json.dumps(entry,ensure_ascii=False,indent=2)+'\n').encode())
    if stage=='start':
        (folder/'workspace.sha256').write_text(workspace_hash(work))
        (folder/'prompt.txt').write_bytes(prompt.encode())
        print('Send only the contents of',folder/'prompt.txt')
    if stage=='repair':
        (folder/'correction.txt').write_bytes(prompt.encode())
    print(stage, 'entry_sha256',file_digest(dest/'entry.json'))
    if installed!=original:
        print('Installation changed. Keep this submission as a failure.',file=sys.stderr)


def template(batch, task, run):
    spec, _, _, _ = verify_inputs(batch)
    folder = batch/'runs'/task/run
    review = dict(source=None,independent=None,first=None,repair=None)
    for stage in ('first','repair'):
        entry = folder/stage/'entry.json'
        if stage=='repair' and not entry.exists():
            continue
        review[stage] = dict(entry_sha256=file_digest(entry),choice_ok=None,
                             checks={k:None for k in spec['tasks'][task]['checks']},
                             visual=None,evidence=[])
    print(json.dumps(review,ensure_ascii=False,indent=2))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest='action',required=True)
    init = subs.add_parser('init')
    for field in ('batch','archive','environment','prefix'):
        init.add_argument(field,type=Path)
    for command in ('template','record'):
        sub = subs.add_parser(command)
        sub.add_argument('batch',type=Path)
        sub.add_argument('task',choices=list(read(TASK_FILE)['tasks']))
        sub.add_argument('run',choices=RUNS)
        if command=='record':
            sub.add_argument('stage',choices=['start','first','repair'])
            sub.add_argument('work',type=Path)
            sub.add_argument('--reply',type=Path)
            sub.add_argument('--correction',type=Path)
    args = vars(parser.parse_args())
    try:
        {'init':initialize,'record':record,'template':template}[args.pop('action')](**args)
    except (ValueError,OSError,KeyError,TypeError) as exc:
        parser.exit(1,f'FAIL: {exc}\n')
