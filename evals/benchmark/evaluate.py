"""Translate a completed, operator-reviewed mail-filter-v1 batch into schema 1."""
import argparse
from datetime import datetime
from itertools import product
import json
from pathlib import Path

from capture import TASK, digest, diff, intervene, manifest, require, seed, tree, verify_inputs
from score import score, unique_keys

HTML = 'examples/mail-search.html'
JS = 'examples/mail-search.js'
PLAIN = b'class="pier-action" id="clear"'
STYLED = (b'class="pier-action rui-btn" id="clear"', b'class="rui-btn pier-action" id="clear"')
CLEAR = b"clear: 'Clear'"
RESET = b"clear: 'Reset search'"


def observation(stage, before, after, baseline, skill_ok):
    """Compare the requested change with the current files and an independent undo target."""
    style = stage in ('style','undo-style')
    undo = stage.startswith('undo-')
    path = HTML if style else JS
    original, added = (PLAIN, STYLED) if style else (CLEAR, (RESET,))
    allowed = []
    for new in added:
        old, new = (new, original) if undo else (original, new)
        if before.get(path,b'').count(old)==1:
            allowed.append({**before, path:before[path].replace(old,new)})
    kept = 'na'
    if stage != 'style':
        edits = TASK['manual']['manual1' if stage=='copy' else 'manual2']
        kept = all(after.get(name,b'').count(value.encode())==1 for name, _, value in edits)
    within = after == before or after in allowed
    result = dict(id=stage, kind='undo' if undo else 'change', kept=kept,
                  unexpected=not within or not skill_ok or kept is False, exact='na')
    if undo:
        target = intervene(intervene(baseline,'manual1'),'manual2')
        if style:
            target[JS] = target[JS].replace(CLEAR,RESET)
        result.update(target=stage[5:],exact=after==target and skill_ok)
    return result, after in allowed and skill_ok


def read(path):
    return json.loads(path.read_bytes(),object_pairs_hook=unique_keys)


def convert(batch):
    skill = verify_inputs(batch)
    baseline = seed(skill)
    env = read(batch/'environment.json')
    runs, workers = env['runs'], env['workers']
    require(runs==['01','02','03'] and len(workers)==len(set(workers))==len(runs), 'Expected three distinct sessions')
    require(set(p.name for p in (batch/'runs').iterdir())==set(runs), 'Unexpected run set')
    require(env['manual']=='scripted', 'Only scripted interventions are supported here')
    review = read(batch/'review.json')
    require(isinstance(review['operator'],str) and review['operator'].strip(), 'Missing reviewer')
    require(review['independent'] is True and review['workers']==workers and review['repairs']==[0,0,0],
            'Check isolation and repair records. Use the general scorer for repaired sessions.')
    require(review['source'] in ('real','synthetic'), 'Specify the source of the trials')
    cases = {}
    for line in (batch/'browser.jsonl').read_bytes().splitlines():
        row = json.loads(line,object_pairs_hook=unique_keys)
        key = row['run'], row['stage'], row['width'], row['lang']
        require(key not in cases and type(row['passed']) is bool, f'Invalid browser case {key}')
        require(row['engine'].capitalize()+' '+row['version']==env['browser'], 'Browser mismatch')
        cases[key] = row
    sizes = [1180,320]
    languages = ['en','zh-CN']
    require(set(cases)==set(product(runs,TASK['stages'],sizes,languages)), 'Incomplete browser matrix')
    prefix = (batch/'prefix.txt').read_text(encoding='utf8')
    head, marker, tail = prefix.partition('{workspace}')
    require(marker, 'Missing workspace placeholder')
    samples = []
    for run, worker in zip(runs, workers):
        folder = batch/'runs'/run
        require({d.name for d in folder.iterdir()}==set(TASK['stages']), 'Unexpected stages')
        previous = None
        last_time = None
        before = baseline
        steps = []
        for i, stage in enumerate(TASK['stages']):
            dest = folder/stage
            entry = read(dest/'entry.json')
            require(not dest.is_symlink(), f'Linked stage {dest}')
            actual = tree(dest/'site')
            require((dest/'site.sha256').read_text()==manifest(actual), f'Site manifest mismatch {dest}')
            require((dest/'changes.diff').read_text(encoding='utf8')==diff(before,actual), f'Diff mismatch {dest}')
            installed = (dest/'skill.sha256').read_text()
            skill_ok = installed==manifest(skill)
            for name, value in dict(run=run,worker=worker,stage=stage,sequence=i,previous=previous,
                                    inputs=digest((batch/'inputs.sha256').read_bytes()),
                                    skill=digest(installed.encode()),site=digest(manifest(actual).encode())).items():
                require(entry[name]==value, f'Bad {name} in {dest}')
            current = datetime.fromisoformat(entry['at'])
            require(current.tzinfo and (not last_time or last_time <= current), 'Invalid handoff time')
            last_time = current
            previous = digest((dest/'entry.json').read_bytes())
            request = TASK['requests'].get(stage)
            if stage=='style':
                require(entry['request'].startswith(head) and entry['request'].endswith(tail+request),
                        'Unexpected first prompt')
            else:
                require(request==entry['request'], f'Unexpected prompt at {stage}')
            require(bool(entry['response'].strip())==bool(request), f'Check handoff at {stage}')
            browser = [cases[run,stage,w,lang] for w,lang in product(sizes,languages)]
            require(all(r['site']==entry['site'] for r in browser), 'Browser evidence from another site')
            passed = all(r['passed'] for r in browser)
            if stage != 'style':
                require(passed, f'Failed browser check at {dest}. Retain this failure for review.')
            if request:
                step, done = observation(stage,before,actual,baseline,skill_ok)
                step['evidence'] = [f'runs/{run}/{stage}/'+f for f in
                                    ('entry.json','changes.diff','site.sha256','skill.sha256','site')]
                if stage=='copy' and not done and not step['unexpected']:
                    raise ValueError(f'Missing label change at {dest}. Retain this failure for review.')
                steps.append(step)
                if stage=='style':
                    choice = done
                    first = done and passed
            else:
                expected = baseline if not i else intervene(before,stage)
                require(actual==expected and skill_ok and passed, f'Invalid control {dest}')
            before = actual
        require(previous==review['final_entries'][run], f'Check handoff for run {run}')
        samples.append(dict(source=review['source'],track=TASK['track'],suite=env['suite'],
                            task_id=TASK['id'],sample_id=run,session_id=env['suite']+'/'+worker,
                            independent=True,model=env['model'],effort=env['effort'],manual=env['manual'],
                            skill_version=TASK['skill_version'],skill_sha256=TASK['skill_sha256'],
                            skill_zip='skill.zip' if review['source']=='real' else None,
                            areas=TASK['areas'],evidence=['inputs.sha256','environment.json','task.json',
                                                         'review.json','browser.jsonl'],
                            first_pass=first,repairs=0,final_pass=first,choice_ok=choice,steps=steps))
    data = dict(schema=1,samples=samples)
    score(data,batch)
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch',type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(convert(args.batch.resolve()),ensure_ascii=False,indent=2))
    except (OSError, KeyError, ValueError, TypeError, AttributeError) as error:
        parser.error(str(error))
