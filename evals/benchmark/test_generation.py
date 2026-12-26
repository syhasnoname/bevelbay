"""Synthetic capture fixtures only. No release archive, browser or model is needed."""
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import generation
import score


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def snapshot(folder):
    paths = sorted(p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file())
    return ''.join(f'{digest(folder / k)}  {k}\n' for k in paths).encode()


class Generation(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.batch = root / 'batch'
        self.batch.mkdir()
        self.spec = generation.read(generation.TASK_FILE)
        for name in ('generation.py', 'score.py'):
            shutil.copyfile(Path(__file__).with_name(name), root / name)
        # Pin a miniature, deliberately synthetic package only in the temporary tool copy.
        with ZipFile(self.batch / 'skill.zip', 'w') as archive:
            archive.writestr('bevelbay/SKILL.md', 'fixture')
            archive.writestr('bevelbay/LICENSE', 'test')
            archive.extractall(root / 'install')
        self.installed = snapshot(root / 'install')
        self.spec['skill_sha256'] = digest(self.batch / 'skill.zip')
        save(root / 'generation.json', self.spec)
        override = patch.object(generation, 'TASK_FILE', root / 'generation.json')
        override.start()
        self.addCleanup(override.stop)
        save(self.batch / 'task.json', self.spec)
        self.env = dict(suite='fixture-01', model='fixture', effort='High', browser='test',
                        tool='test', isolation='isolated', tasks=['prints', 'sounds'],
                        runs=['01', '02', '03'], languages=['en', 'zh-CN'], widths=[1180, 320],
                        max_repairs=1, manual='none')
        save(self.batch / 'environment.json', self.env)
        self.prefix = 'Build offline.\n'
        (self.batch / 'prefix.txt').write_bytes(self.prefix.encode())
        self.lock()
        for task in self.env['tasks']:
            for run in self.env['runs']:
                self.record(task, run)
        self.folder = self.batch / 'runs/prints/01'
        self.review = self.folder / 'review.json'

    def lock(self):
        names = ('task.json', 'skill.zip', 'prefix.txt', 'environment.json')
        lines = [f'{digest(self.batch / k)}  {k}\n' for k in names]
        (self.batch / 'inputs.sha256').write_bytes(''.join(lines).encode())

    def record(self, task, run, repair=False, worker=None):
        question = self.spec['tasks'][task]
        folder = self.batch / 'runs' / task / run
        review = dict(source='real', independent=True, repair=None)
        previous = None
        head = self.prefix.replace('{workspace}', f'/workspace/example/{task}{run}')
        requests = [None, head + question['prompt'], 'Fix the observed error.']
        for i, stage in enumerate(['start', 'first', 'repair'][:3 if repair else 2]):
            dest = folder / stage
            site = dest / 'site'
            site.mkdir(parents=True, exist_ok=True)
            if i:
                (site / 'index.html').write_bytes(stage.encode())
            (dest / 'site.sha256').write_bytes(snapshot(site))
            (dest / 'skill.sha256').write_bytes(self.installed)
            save(dest / 'entry.json', dict(task=task, run=run, worker=worker or task+run,
                 stage=stage, previous=previous, at=f'2026-01-01T00:00:0{i}+00:00',
                 request=requests[i], response='Done' if i else ''))
            previous = digest(dest / 'entry.json')
            if i:
                evidence = dest / 'observations.txt'
                evidence.write_bytes(b'synthetic observations')
                review[stage] = dict(entry_sha256=previous, choice_ok=True, visual=True,
                                     checks=dict.fromkeys(question['checks'], True),
                                     evidence=[evidence.relative_to(self.batch).as_posix()])
        save(folder / 'review.json', review)
        return review

    def cli(self, script, *args):
        return subprocess.run([sys.executable, '-B', str(self.batch.parent / script), *args],
                              capture_output=True, encoding='utf-8', cwd=self.batch)

    def test_standalone_conversion_and_scoring(self):
        command = self.cli('generation.py', '.')
        self.assertEqual(command.returncode, 0, command.stderr)
        self.assertEqual(command.stdout, self.cli('generation.py', '.').stdout)
        (self.batch / 'session.json').write_text(command.stdout, encoding='utf-8')
        result = self.cli('score.py', 'session.json', '--json')
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report['unique_sessions'], 6)
        self.assertEqual([(g['areas'], g['requests']) for g in report['groups']],
                         [(['A'], 3), (['A', 'B'], 3)])
        for g in report['groups']:
            self.assertEqual(g['metrics']['first_pass']['numerator'], 3)
            for key in ('unexpected', 'kept', 'exact'):
                self.assertEqual(g['metrics'][key]['na'], 3)
        for lang in ('en', 'zh-CN'):
            self.assertEqual(self.cli('score.py', 'session.json', '--lang', lang).returncode, 0)

    def test_first_draft_and_repairs(self):
        review = self.record('prints', '01', repair=True)
        review['first']['choice_ok'] = False
        save(self.review, review)
        other = self.record('prints', '02', repair=True)
        other['first']['checks']['invalid'] = other['repair']['visual'] = False
        save(self.folder.parent / '02/review.json', other)
        third = self.record('prints', '03')
        third['first']['visual'] = False
        save(self.folder.parent / '03/review.json', third)
        data = generation.convert(self.batch)
        rows = data['samples'][:3]
        self.assertEqual([(r['first_pass'], r['repairs'], r['final_pass'], r['choice_ok']) for r in rows],
                         [(False, 1, True, False), (False, 1, False, True), (False, 0, False, True)])
        evidence = rows[0]['steps'][0]['evidence']
        for stage in ('first', 'repair'):
            self.assertIn(review[stage]['evidence'][0], evidence)
        group = score.score(data, self.batch)['groups'][0]
        self.assertEqual(group['metrics']['repairs']['value'], 2/3)
        self.assertEqual(group['requests'], 3)

    def test_complete_prompt(self):
        prompt = self.spec['tasks']['prints']['prompt']
        path = '/workspace/example/prints01'
        for prefix in (self.prefix, 'Work in {workspace}。\n'):
            self.prefix = prefix
            (self.batch / 'prefix.txt').write_bytes(prefix.encode())
            self.lock()
            for task in self.env['tasks']:
                for run in self.env['runs']:
                    self.record(task, run)
            self.assertEqual(len(generation.convert(self.batch)['samples']), 6)
            head = prefix.replace('{workspace}', path)
            bad = ['Hint. ' + head, head + 'Hint. ', '']
            if '{workspace}' in prefix:
                for value in ('', 'not-a-path', '/workspace/x\nHint', '/workspace/x\rHint', '/workspace/x Hint',
                              '/workspace/x\u2028Hint', '/workspace/../other', path + ':Hint', path + '。额外提示'):
                    bad.append(prefix.replace('{workspace}', value))
                self.assertTrue(generation.first_request(
                    prefix.replace('{workspace}', r'C:\jobs\prints01') + prompt, prefix, prompt))
            for addition in bad:
                with self.subTest(prefix=prefix, addition=addition):
                    review = self.record('prints', '01')
                    entry = self.folder / 'first/entry.json'
                    save(entry, {**generation.read(entry), 'request': addition + prompt})
                    review['first']['entry_sha256'] = digest(entry)
                    save(self.review, review)
                    self.reject('First prompt changed')
        (self.batch / 'prefix.txt').write_bytes(b'{workspace}/{workspace}')
        self.lock()
        self.reject('Invalid prefix')

    def test_bilingual_examples(self):
        docs = [Path(__file__).with_name(name).read_text(encoding='utf-8')
                for name in ('generation.md', 'generation.zh-CN.md')]
        blocks = [re.findall(r'```(.*?)```', doc, re.S) for doc in docs]
        self.assertEqual(*blocks)
        env, start, review = [json.loads(b[5:]) for b in blocks[0] if b.startswith('json\n')]
        for doc in docs:
            rows = re.findall(r'^\| `?([a-z][a-z-]+)`? \|', doc, re.M)
            self.assertEqual(rows, [key for task, spec in self.spec['tasks'].items()
                                    for key in [task, *spec['checks']]])
        save(self.batch / 'environment.json', env)
        self.lock()
        save(self.folder / 'start/entry.json', start)
        first = self.folder / 'first/entry.json'
        save(first, {**generation.read(first), 'previous': digest(self.folder / 'start/entry.json'),
                     'at': '2026-01-01T10:01:00Z'})
        review['first']['entry_sha256'] = digest(first)
        note = self.batch / review['first']['evidence'][0]
        note.parent.mkdir()
        note.write_bytes(b'Fixture: invalid quantity still has a total.')
        save(self.review, review)
        self.assertFalse(generation.convert(self.batch)['samples'][0]['first_pass'])

    def test_installation_changes(self):
        self.record('prints', '01', repair=True)
        changed = b'0' * 64 + self.installed[64:]
        (self.folder / 'first/skill.sha256').write_bytes(changed)
        row = generation.convert(self.batch)['samples'][0]
        self.assertFalse(row['first_pass'])
        self.assertTrue(row['final_pass'])
        (self.folder / 'repair/skill.sha256').write_bytes(changed)
        self.assertFalse(generation.convert(self.batch)['samples'][0]['final_pass'])
        (self.folder / 'start/skill.sha256').write_bytes(changed)
        self.reject('starting point')

    def test_missing_entry_and_correction_record(self):
        self.record('prints', '01', repair=True)
        stage = self.folder / 'first'
        (stage / 'site/index.html').rename(stage / 'site/other.html')
        (stage / 'site.sha256').write_bytes(snapshot(stage / 'site'))
        correction = self.folder / 'correction.txt'
        correction.write_bytes(b'Fix the observed error.\n')
        row = generation.convert(self.batch)['samples'][0]
        self.assertFalse(row['first_pass'])
        self.assertTrue(row['final_pass'])
        correction.write_bytes(b'A different request.')
        self.reject('Correction changed')

    def reject(self, message=''):
        with self.assertRaisesRegex(ValueError, message):
            generation.convert(self.batch)

    def test_review_evidence_and_verdicts(self):
        original = generation.read(self.review)
        for key, bad in [('choice_ok', 1), ('visual', None), ('entry_sha256', '0'*64),
                         ('checks', {}), ('checks', dict(original['first']['checks'], price=0)),
                         ('evidence', []), ('evidence', ['missing']), ('evidence', ['../generation.json']),
                         ('evidence', [str(self.review)]), ('evidence', ['runs/prints/01/start/site'])]:
            with self.subTest(key=key, value=bad):
                save(self.review, dict(original, first={**original['first'], key: bad}))
                self.reject()
        for bad in [dict(independent=1), dict(source='synthetic'), dict(repair=original['first'])]:
            save(self.review, {**original, **bad})
            self.reject()
        self.review.write_bytes(b'{"first":null,"first":null}')
        self.reject('duplicate JSON key')

    def test_entry_and_snapshot_integrity(self):
        entry = self.folder / 'first/entry.json'
        for bad in [dict(previous=None), dict(worker='other'), dict(run='02'), dict(request='wrong'),
                    dict(response=' '), dict(at='2025-01-01T00:00:00Z')]:
            with self.subTest(bad=bad):
                review = self.record('prints', '01')
                save(entry, {**generation.read(entry), **bad})
                review['first']['entry_sha256'] = digest(entry)
                save(self.review, review)
                self.reject()
        for name in ('site/index.html', 'site.sha256', 'skill.sha256'):
            self.record('prints', '01')
            (self.folder / 'first' / name).write_bytes(b'changed')
            self.reject()

    def test_duplicate_identity_and_excess_repairs(self):
        self.record('sounds', '03', worker='prints01')
        self.reject('session_id')
        self.record('sounds', '03')
        self.record('prints', '01', repair=True)
        self.reject('Repair after')
        (self.folder / 'repair2').mkdir()
        self.reject('stages')

    def test_missing_run_has_no_partial_output(self):
        (self.batch / 'runs/sounds/03').rename(self.batch / 'omitted')
        result = self.cli('generation.py', '.')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, '')
        self.assertIn('sounds', result.stderr)

    def test_frozen_inputs(self):
        (self.batch / 'prefix.txt').write_bytes(b'substituted')
        self.reject('Inputs changed')
        save(self.batch / 'environment.json', dict(self.env, max_repairs=True))
        self.lock()
        self.reject('Environment')
        save(self.batch / 'environment.json', self.env)
        (self.batch / 'skill.zip').write_bytes(b'wrong')
        self.lock()
        self.reject('Skill ZIP')
        save(self.batch / 'task.json', dict(self.spec, skill_sha256=digest(self.batch / 'skill.zip')))
        self.lock()
        self.reject('Task changed')


if __name__ == '__main__':
    unittest.main()
