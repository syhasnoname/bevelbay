"""Exercise the standalone command with disposable fixtures and no project data."""
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile


HERE = Path(__file__).resolve().parent


class TestScore(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.work = Path(tmp.name)
        self.bundle = self.work / 'test bundle'
        self.bundle.mkdir()
        self.path = self.bundle / 'session.json'
        shutil.copyfile(HERE/'score.py', self.work/'score.py')
        self.archive = self.bundle/'skill.zip'
        with ZipFile(self.archive, 'w') as z:
            z.writestr('example/SKILL.md', 'Fixture')
        self.digest = sha256(self.archive.read_bytes()).hexdigest()
        proof = self.bundle/'proof'
        proof.mkdir()
        for name in ['a', 'b', 'u1', 'u2']:
            (proof/f'{name}.txt').write_text(name, encoding='utf-8')

    def sample(self, name='one', **overrides):
        # Fixtures exercise the real-record validation path. No model is invoked.
        steps = []
        for step_id, target in [('a', None), ('b', None), ('u1', 'b'), ('u2', 'a')]:
            step = dict(id=step_id, kind='change', unexpected=False, kept=True,
                        exact='na', evidence=[f'proof/{step_id}.txt'])
            if target:
                step.update(kind='undo', target=target, exact=True)
            steps.append(step)
        row = dict(source='real', track='fixed', suite='batch', task_id='edit', sample_id=name,
                   session_id='trial/'+name, areas=list('CDEF'), independent=True, model='test',
                   effort='high', manual='scripted', skill_version='sample', skill_zip='skill.zip',
                   skill_sha256=self.digest, evidence=['proof'], first_pass=True, repairs=0,
                   final_pass=True, choice_ok=True, steps=steps)
        return {**row, **overrides}

    def invoke(self, *args, error=False):
        result = subprocess.run([sys.executable, '-I', '-B', 'score.py', self.path, *args],
                                cwd=self.work, capture_output=True, encoding='utf-8')
        if error:
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn('Traceback', result.stderr)
            self.assertEqual(result.stdout, '')
            return result.stderr
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout

    def report(self, *samples, error=False):
        self.path.write_text(json.dumps(dict(schema=1, samples=samples)), encoding='utf-8')
        result = self.invoke('--json', error=error)
        return result if error else json.loads(result)

    def test_group_and_traces(self):
        a = self.sample()
        b = self.sample('two', first_pass=False, repairs=2, choice_ok=False)
        c = self.sample('three', first_pass=False, repairs=1, final_pass=False)
        b['steps'][0].update(kept='na')
        b['steps'][2].update(kept=False, unexpected=True, exact=False)
        c['steps'][3].update(kept=None, unexpected=None, exact=None)
        result = self.report(a, b, c, deepcopy(a))
        self.assertEqual(result['duplicates'], ['trial/one'])
        self.assertEqual(result['real_independent'], 3)
        self.assertEqual(result['input_sha256'], sha256(self.path.read_bytes()).hexdigest())
        group, = result['groups']
        self.assertEqual(group['requests'], 12)
        expected = dict(first_pass=(1, 3, 0, 0), repairs=(3, 3, 0, 0), final_pass=(2, 3, 0, 0),
                        choice_ok=(2, 3, 0, 0), unexpected=(1, 11, 1, 0), kept=(9, 10, 1, 1),
                        exact=(4, 5, 1, 6))
        for key, (total, n, missing, na) in expected.items():
            self.assertEqual(group['metrics'][key], dict(numerator=total, denominator=n, value=total/n,
                                                        missing=missing, na=na))
        _, repaired, incomplete = group['observations']
        self.assertEqual(repaired['failed'], ['first_pass', 'choice_ok'])
        self.assertEqual(repaired['steps'][0]['na'], ['kept', 'exact'])
        self.assertEqual(repaired['steps'][2]['failed'], ['unexpected', 'kept', 'exact'])
        self.assertEqual(incomplete['steps'][3]['missing'], ['unexpected', 'kept', 'exact'])
        self.assertEqual(result, json.loads(self.invoke('--json')))
        en, zh = self.invoke(), self.invoke('--lang', 'zh-CN')
        self.assertEqual(en, self.invoke('--lang', 'en'))
        self.assertIn('First-draft pass rate', en)
        self.assertIn('首稿通过率', zh)
        self.assertIn('Scope, Manual edits, Exact undo', en)
        self.assertIn('修改范围、手改保留、精确撤回', zh)
        self.assertEqual(re.findall(r'\d+(?:\.\d+)?%?', en), re.findall(r'\d+(?:\.\d+)?%?', zh))
        for doc in [en, zh]:
            for token in ['trial/two', 'trial/three', 'proof/u1.txt', 'proof/u2.txt',
                          '33.3%', '66.7%', '9.1%', '90.0%', '80.0%', self.digest]:
                self.assertIn(token, doc)
            self.assertNotIn(str(self.work), doc)

    def test_missing_not_applicable_and_zero(self):
        r = self.sample(first_pass=None, repairs=None, final_pass=None, choice_ok='na',
                        manual='none', areas=['A'], steps=[
                            dict(id='start', kind='new', unexpected='na', kept='na',
                                 exact='na', evidence=['proof'])])
        metrics = self.report(r)['groups'][0]['metrics']
        self.assertTrue(all(m['value'] is None and m['denominator'] == 0 for m in metrics.values()))
        self.assertEqual(metrics['choice_ok']['na'], 1)
        self.assertEqual(metrics['repairs']['missing'], 1)
        self.assertIn('| 0 | 0 | 1 | 0 | — |', self.invoke())
        self.assertEqual(self.report()['groups'], [])

    def test_group_boundaries(self):
        rows = [self.sample(), self.sample('same', areas=list('FEDC'))]
        for key, value in [('task_id','other'), ('suite','other'), ('model','other'), ('effort','low'),
                           ('manual','human'), ('skill_version','other'), ('areas',['C']),
                           ('track','holdout'), ('track','replay')]:
            rows.append(self.sample(key+str(len(rows)), **{key:value}))
        rows.extend([self.sample('s1', source='synthetic', skill_zip=None),
                     self.sample('s2', source='synthetic', skill_zip=None, skill_sha256='a'*64),
                     self.sample('r1', track='replay', model=None),
                     self.sample('r2', track='replay', model=None),
                     self.sample('r3', track='replay', independent=None, skill_zip=None, skill_sha256=None)])
        result = self.report(*rows)
        self.assertEqual(len(result['groups']), len(rows)-1)
        self.assertEqual(len(result['groups'][0]['sessions']), 2)
        self.assertEqual(result['real_independent'], len(rows)-3)
        self.assertEqual(result['groups'][-1]['isolated'], 'trial/r3')

    def test_duplicate_conflicts(self):
        original = self.sample()
        self.assertIn('session_id', self.report(original, self.sample(suite='other'), error=True))
        self.assertIn('sample_id', self.report(original, self.sample(session_id='another'), error=True))
        original['steps'].append(original['steps'][0])
        self.assertIn('steps[4]', self.report(original, error=True))

    def test_invalid_values_and_repairs(self):
        for patch in [dict(repairs=-1), dict(repairs=True), dict(repairs=0.5), dict(repairs=1),
                      dict(final_pass=False), dict(first_pass=False), dict(choice_ok=False),
                      dict(first_pass=1), dict(extra=0), dict(manual='none'), dict(steps=[]),
                      dict(independent=False), dict(model=None), dict(areas=['C','C']),
                      dict(areas=[[]]), dict(task_id=' '), dict(evidence=[]), dict(skill_zip=None)]:
            with self.subTest(patch=patch):
                self.report(self.sample(**patch), error=True)

    def test_first_pass_conflicts_with_first_step_failure(self):
        for field, value in [('unexpected', True), ('kept', False)]:
            with self.subTest(field=field):
                row = self.sample('two')
                row['steps'][0][field] = value
                error = self.report(self.sample(), row, error=True)
                self.assertIn('samples[1]: steps[0]:', error)
                self.assertIn('first_pass', error)
                self.assertIn(field, error)

    def test_first_pass_is_independent_of_later_failures_and_missing_checks(self):
        later = self.sample()
        later['steps'][1].update(unexpected=True, kept=False)
        missing = self.sample('two')
        missing['steps'][0].update(unexpected=None, kept=None)
        repaired = self.sample('three', first_pass=False, repairs=1)
        repaired['steps'][0].update(unexpected=True, kept=False)
        group, = self.report(later, missing, repaired)['groups']
        self.assertEqual(group['metrics']['first_pass']['numerator'], 2)
        self.assertEqual(group['metrics']['final_pass']['numerator'], 3)
        a, b, c = group['observations']
        self.assertEqual(a['steps'][1]['failed'], ['unexpected', 'kept'])
        self.assertEqual(b['steps'][0]['missing'], ['unexpected', 'kept'])
        self.assertEqual(c['steps'][0]['failed'], ['unexpected', 'kept'])

    def test_invalid_requests(self):
        for index, patch in [(0, dict(target='b')), (0, dict(exact=False)), (1, dict(kind='new')),
                             (1, dict(unexpected='na')), (2, dict(exact='na')), (2, dict(target='u2')),
                             (2, dict(target='u1')), (2, dict(target='missing')), (3, dict(target='b')),
                             (3, dict(target='u1')), (3, dict(kept=1))]:
            with self.subTest(patch=patch):
                row = self.sample()
                row['steps'][index].update(patch)
                self.assertIn(f'steps[{index}]', self.report(row, error=True))

    def test_paths_and_package(self):
        for path in ['missing', '.', '../score.py', 'proof/../skill.zip', str(self.archive),
                     r'C:\test\file', '//host/share', '/rooted']:
            self.report(self.sample(evidence=[path]), error=True)
        row = self.sample()
        row['steps'][0]['evidence'] = ['missing']
        self.assertIn('steps[0]', self.report(row, error=True))
        self.report(self.sample(skill_zip='proof'), error=True)
        self.report(self.sample(skill_zip=str(self.archive)), error=True)
        self.report(self.sample(skill_sha256='invalid'), error=True)
        self.archive.write_bytes(b'replaced')
        self.assertIn('SHA-256 mismatch', self.report(self.sample(), error=True))

    def test_symlink_outside_input_directory(self):
        outside = self.work/'other.zip'
        shutil.copyfile(self.archive, outside)
        try:
            (self.bundle/'link').symlink_to(outside)
        except (NotImplementedError, OSError):
            self.skipTest('Symlinks unavailable')
        self.report(self.sample(skill_zip='link'), error=True)
        self.report(self.sample(evidence=['link']), error=True)

    def test_invalid_json_and_options(self):
        for raw in [b'\xff', b'{', b'null', b'{"schema":true,"samples":[]}',
                    b'{"schema":1,"schema":1,"samples":[]}', b'{"schema":1,"samples":[{}]}']:
            self.path.write_bytes(raw)
            self.invoke(error=True)
        self.report()
        self.invoke('--lang', 'es', error=True)
        self.invoke('--json', '--lang', 'en', error=True)

    def test_documented_example(self):
        examples = []
        for name in ['README.md', 'README.zh-CN.md']:
            text = (HERE/name).read_text(encoding='utf-8')
            examples.append(re.search(r'\x60\x60\x60json\n(.*?)\n\x60\x60\x60', text, re.S)[1])
        self.assertEqual(*examples)
        self.path.write_text(examples[0], encoding='utf-8')
        report = json.loads(self.invoke('--json'))
        self.assertEqual(report['real_sessions'], 0)
        metrics = report['groups'][0]['metrics']
        self.assertEqual(metrics['first_pass']['value'], 0)
        self.assertEqual(metrics['final_pass']['value'], 1)
        self.assertEqual(metrics['unexpected']['value'], 0.5)
        self.assertEqual(metrics['exact']['value'], 1)


if __name__ == '__main__':
    unittest.main()
