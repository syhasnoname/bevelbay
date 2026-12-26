"""Reconcile the frozen Harbor trials and their independent controls, without running any apps."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import sys

from build_harbor import CONTROLS, PROBE, snapshot
from capture import diff, digest, manifest, require, tree
from generation import first_request, read
from harbor_rules import judge, manual
from record_harbor import RUNS, TASK, inputs, seed, stages
from score import score, text, unique_keys


def checksum(path):
    return digest(path.read_bytes())


def observations(folder, site, stage, browser):
    """Require two widths in each mode, bound to this source tree and probe version."""
    records = tree(folder)
    lock = records.pop('files.sha256')
    require(lock == manifest(records).encode(), f'Evidence changed at {folder}')
    require(records['site.sha256'] == manifest(site).encode(), f'Wrong site at {folder}')
    require(records['probe.sha256'] == (checksum(PROBE)+'\n').encode(), 'Probe version differs')
    built = records['prod.sha256']
    require(built.startswith((digest(records['manifest.json'])+'  .vite/manifest.json\n').encode())
            and b'  index.html\n' in built, 'Incomplete production manifest')
    rows = {}
    for mode in ('dev', 'prod'):
        for line in records[mode+'.jsonl'].splitlines():
            row = json.loads(line, object_pairs_hook=unique_keys)
            key = (mode, row['width'])
            require(key not in rows and row['mode'] == mode and row['stage'] == stage
                    and row['engine'].capitalize()+' '+row['version'] == browser,
                    f'Unexpected observation at {folder} {key}')
            require(type(row['passed']) is bool and row['steps'] and row['resources']
                    and row.get('failure', {}).get('phase') not in ('setup', 'browser'),
                    f'Incomplete observation at {folder} {key}')
            if row['passed']:
                require(not row['errors'] and len(row['detached']) == 3
                        and set(row['outside']) == {'initial', 'open', 'closed'}
                        and {'open', 'closed'} <= row['screens'].keys()
                        and all(records[name].startswith(b'\x89PNG') for name in row['screens'].values()),
                        f'Incomplete success at {folder} {key}')
            rows[key] = row
    require(set(rows) == {(mode, width) for mode in ('dev', 'prod') for width in (1180, 320)},
            f'Incomplete matrix at {folder}')
    return rows, built


def validate_entry(path, expected, previous_time, request):
    entry = read(path)
    for name, value in expected.items():
        require(entry[name] == value, f'Wrong {name} at {path}')
    stamp = datetime.fromisoformat(entry['at'].replace('Z', '+00:00'))
    require(stamp.tzinfo and (not previous_time or stamp >= previous_time), 'Out-of-order delivery')
    if entry['stage'] == 'repair':
        require(entry['request'].strip(), 'Missing repair prompt')
    else:
        require(entry['request'] == request, f'Prompt changed at {path}')
    require(isinstance(entry['response'], str) and
            bool(entry['response'].strip()) == bool(entry['request']), f'Invalid response at {path}')
    return stamp


def trial(batch, run, worker, context, controls):
    env, skill, prefix = context
    folder = batch/'runs'/run
    order = stages((folder/'repair').exists())
    for root in (folder, batch/'browser'/run):
        require({p.name for p in root.iterdir()} == set(order), f'Unexpected stages in {root}')
    prompt = (folder/'start/prompt.txt').read_bytes().decode()
    require(first_request(prompt, prefix, TASK['requests']['list']), 'Wrong first request')
    base = before = seed()
    previous = stamp = None
    chain = []
    steps = []
    initial = choice = final = None
    for stage in order:
        dest = folder/stage
        evidence = batch/'browser'/run/stage
        actual = snapshot(batch, run, stage)
        require((dest/'changes.diff').read_bytes() == diff(before, actual).encode(), 'Diff mismatch')
        installed = (dest/'skill.sha256').read_bytes()
        require(installed, 'Missing installation manifest')
        intact = installed == manifest(skill).encode()
        expected = dict(run=run, worker=worker, stage=stage, previous=previous,
                        inputs=checksum(batch/'inputs.sha256'), site=checksum(dest/'site.sha256'),
                        skill=digest(installed))
        request = prompt if stage == 'list' else TASK['requests'].get(stage)
        stamp = validate_entry(dest/'entry.json', expected, stamp, request)
        previous = checksum(dest/'entry.json')
        chain.append([stage, previous, checksum(evidence/'files.sha256')])
        rows, built = observations(evidence, actual, stage, env['browser'])
        control, reference = controls[CONTROLS[stage]]
        passed = all(r['passed'] for r in rows.values())
        spill = any(r['passed'] and r['outside'] != control[k]['outside'] for k, r in rows.items())
        if stage == 'start' or stage in TASK['manual']:
            wanted = manual(before, stage) if stage != 'start' else base
            require(actual == wanted and intact and passed and not spill, f'Invalid control at {dest}')
            if stage == 'start':
                require(built == reference, 'Unexpected initial production build')
        else:
            verdict = judge(base, before, actual, skill, stage)
            done = verdict['done'] and intact and passed and not spill
            refs = [str(p.relative_to(batch)) for p in
                    (dest/'entry.json', dest/'site.sha256', dest/'changes.diff', evidence/'files.sha256',
                     evidence/'dev.jsonl', evidence/'prod.jsonl', evidence/'prod.sha256',
                     batch/'browser/control'/CONTROLS[stage]/'prod.sha256')]
            if stage == 'repair':
                require(initial is False, 'Repair after a passing first draft')
                final = done
                steps[0]['evidence'].extend(refs)
            else:
                undo = stage.startswith('undo-')
                step = dict(id=stage, kind='undo' if undo else 'change', kept=verdict['kept'],
                            exact='na', unexpected=verdict['unexpected'] or spill or not intact, evidence=refs)
                if undo:
                    step.update(target=stage[5:], exact=verdict['exact'] and built == reference
                                and passed and intact and not spill)
                if stage == 'list':
                    initial = final = done
                    choice = verdict['choice_ok']
                steps.append(step)
                if stage == 'copy':
                    require(done, f'Review incomplete title change separately at {dest}')
        before = actual
    sample = dict(source='real', track=TASK['track'], areas=TASK['areas'], suite=env['suite'],
                  task_id=TASK['id'], sample_id=run, session_id=env['suite']+'/'+worker,
                  model=env['model'], effort=env['effort'], manual=env['manual'], independent=True,
                  skill_version=TASK['skill_version'], skill_sha256=TASK['skill_sha256'], skill_zip='skill.zip',
                  first_pass=initial, final_pass=final, repairs=int('repair' in order), choice_ok=choice,
                  evidence=['inputs.sha256', 'task.json', 'environment.json', 'review.json'], steps=steps)
    return sample, chain


def convert(batch, operator=None):
    context = inputs(batch)
    env = context[0]
    require({p.name for p in (batch/'runs').iterdir()} == set(RUNS), 'Expected three runs')
    controls, hashes = {}, {}
    for stage in sorted(set(CONTROLS.values())):
        folder = batch/'browser/control'/stage
        controls[stage] = observations(folder, snapshot(batch, 'control', stage), stage, env['browser'])
        require(all(row['passed'] for row in controls[stage][0].values()), f'Invalid control {stage}')
        hashes[stage] = checksum(folder/'files.sha256')
    samples, chains = [], {}
    for run, worker in zip(RUNS, env['workers']):
        row, chains[run] = trial(batch, run, worker, context, controls)
        samples.append(row)
    path = batch/'review.json'
    review = dict(independent=True, inputs=checksum(batch/'inputs.sha256'), runs=chains, controls=hashes)
    if operator is not None:
        require(text(operator), 'Supply reviewer name')
        with path.open('x', encoding='utf8') as f:
            json.dump(dict(review, operator=operator), f, ensure_ascii=False, indent=2)
            f.write('\n')
    stored = read(path)
    require(text(stored.pop('operator')) and stored.get('independent') is True
            and stored == review, 'Check independent review and frozen evidence')
    data = dict(schema=1, samples=samples)
    score(data, batch)
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch', type=Path)
    parser.add_argument('--attest', metavar='REVIEWER',
                        help='Confirm fresh independent real trials and checked evidence. Writes review.json once.')
    args = parser.parse_args()
    try:
        print(json.dumps(convert(args.batch.resolve(), args.attest), ensure_ascii=False, indent=2))
    except (ValueError, OSError, KeyError, TypeError, AttributeError) as exc:
        parser.exit(1, f'FAIL: {exc}\n')
