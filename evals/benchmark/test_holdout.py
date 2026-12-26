"""Synthetic protocol fixtures. These test the real-record format, never actual trials."""
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

import holdout
import score


class Holdout(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name).resolve()
        package = self.base / 'private-archive.zip'
        with ZipFile(package, 'w') as archive:
            archive.writestr('fiction/SKILL.md', 'private-fixture')
        self.digest = sha256(package.read_bytes()).hexdigest()
        (self.base / 'private-evidence').write_bytes(b'Synthetic check')
        shared = dict(suite='private-suite', track='holdout', skill_version='private-version',
                      skill_sha256=self.digest, model='private-model')
        self.plan = dict(shared, max_repairs=1, runs=['01', '02', '03'], browser='private-browser',
                         tasks=[dict(id='private-alpha', areas=['A', 'B'], effort='private-level',
                                     manual='none', steps=['start', 'first'], prompt='private-prompt'),
                                dict(id='private-beta', areas=['C', 'D', 'E', 'F'], effort='private-other',
                                     manual='scripted', steps=['start', 'first', 'manual1', 'second',
                                                               'manual2', 'undo-first', 'undo-second'])])
        self.rows = []
        for task in self.plan['tasks']:
            for run in self.plan['runs']:
                new = task['manual'] == 'none'
                steps = [dict(id='first', kind='new' if new else 'change', kept='na', exact='na',
                              unexpected='na' if new else False, evidence=['private-evidence'])]
                if not new:
                    steps.append(dict(id='second', kind='change', unexpected=False, kept=True,
                                      exact='na', evidence=['private-evidence']))
                    for name in ('first', 'second'):
                        steps.append(dict(id='undo-' + name, kind='undo', target=name, unexpected=False,
                                          kept=True, exact=True, evidence=['private-evidence']))
                sample = task['id'] + '/' + run
                self.rows.append(dict(shared, task_id=task['id'], sample_id=sample,
                                      session_id='private-session-' + sample, source='real',
                                      independent=True, skill_zip=package.name, effort=task['effort'],
                                      areas=task['areas'][:], manual=task['manual'], first_pass=True,
                                      final_pass=True, repairs=0, choice_ok=True, steps=steps,
                                      evidence=['private-evidence']))
        self.data = dict(schema=1, samples=self.rows)

    def run_cli(self, *options, ok=True, raw=None):
        plan = self.base / 'private-plan.json'
        session = self.base / 'private-session.json'
        plan.write_bytes(json.dumps(self.plan).encode())
        session.write_bytes(json.dumps(self.data).encode() if raw is None else raw)
        result = subprocess.run([sys.executable, '-B', str(Path(holdout.__file__).resolve()),
                                 plan, session, *options], cwd=self.base, capture_output=True, encoding='utf-8')
        for secret in ('private-', self.digest, str(self.base), 'Traceback', 'sample_id', 'task_id',
                       'session_id', 'evidence/', 'skill_zip', '01/'):
            self.assertNotIn(secret, result.stdout + result.stderr)
        if ok:
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stderr, '')
        else:
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(result.stdout, '')
        return result.stdout

    def invalid(self, plan=None, data=None):
        with self.assertRaises(ValueError):
            holdout.summarize(self.plan if plan is None else plan,
                              self.data if data is None else data, self.base)

    def test_counts_failures_missing_and_languages(self):
        self.rows[0].update(first_pass=False, repairs=1, final_pass=True, choice_ok=False)
        self.rows[1].update(first_pass=None, repairs=None, final_pass=None, choice_ok=None)
        self.rows[2]['choice_ok'] = 'na'
        self.rows[3]['steps'][2].update(unexpected=True, kept=False, exact=False)
        self.rows[4]['steps'][3].update(unexpected=None, kept=None, exact=None)
        self.rows.reverse()
        output = json.loads(self.run_cli('--json'))
        self.assertEqual(set(output), {'tasks'})
        first, second = output['tasks']
        self.assertEqual([g['task'] for g in output['tasks']], ['Task 1', 'Task 2'])
        self.assertEqual([(g['sessions'], g['requests']) for g in output['tasks']], [(3, 3), (3, 12)])
        self.assertEqual(first['metrics']['first_pass'], dict(numerator=1, denominator=2,
                         failed=1, missing=1, na=0, value=.5))
        self.assertEqual(first['metrics']['repairs']['value'], .5)
        self.assertIsNone(first['metrics']['repairs']['failed'])
        self.assertEqual(first['metrics']['final_pass']['numerator'], 2)
        self.assertEqual(first['metrics']['choice_ok']['na'], 1)
        self.assertIsNone(first['metrics']['exact']['value'])
        for name in ('unexpected', 'kept', 'exact'):
            self.assertEqual(second['metrics'][name]['failed'], 1)
            self.assertEqual(second['metrics'][name]['missing'], 1)
        raw = score.score(self.data, self.base)
        for group in output['tasks']:
            self.assertEqual(set(group), {'task', 'areas', 'sessions', 'requests', 'metrics'})
            reference = next(g for g in raw['groups'] if g['areas'] == group['areas'])
            self.assertEqual(set(group['metrics']), set(score.LABELS))
            for name, counts in group['metrics'].items():
                self.assertEqual({k:v for k,v in counts.items() if k != 'failed'}, reference['metrics'][name])
        en, zh = self.run_cli('--lang', 'en'), self.run_cli('--lang', 'zh-CN')
        self.assertEqual(en, self.run_cli())
        for english, chinese in score.LABELS.values():
            self.assertEqual(en.count('| ' + english + ' |'), 2)
            self.assertEqual(zh.count('| ' + chinese + ' |'), 2)
        for report in (en, zh):
            self.assertIn('| 1 | 2 | 1 | 1 | 0 | 50.0% |', report)

    def test_duplicate_or_missing(self):
        self.invalid(data=dict(schema=1, samples=self.rows[:-1]))
        self.invalid(data=dict(schema=1, samples=self.rows + self.rows[:1]))
        self.invalid(data=dict(schema=1, samples=[self.rows[0]] + self.rows[:-1]))
        self.invalid(plan=dict(self.plan, tasks=[self.plan['tasks'][0]]*2))
        self.rows[-1]['session_id'] = self.rows[0]['session_id']
        self.invalid()
        self.run_cli('--json', ok=False)

    def test_first_step_failure_blocks_passing_draft(self):
        steps = self.rows[3]['steps']
        original = steps[0]
        for field, value in [('unexpected', True), ('kept', False)]:
            with self.subTest(field=field):
                steps[0] = {**original, field: value}
                self.invalid()
                self.run_cli('--json', ok=False)

    def test_documented_example(self):
        docs = [Path(__file__).with_name(name).read_text(encoding='utf-8')
                for name in ('holdout.md', 'holdout.zh-CN.md')]
        blocks = [re.findall(r'```(.*?)```', doc, re.S) for doc in docs]
        self.assertEqual(*blocks)
        plan = json.loads(blocks[0][0].removeprefix('json\n'))
        plan['skill_sha256'] = self.digest
        for task, previous in zip(plan['tasks'], self.plan['tasks']):
            for row in self.rows:
                if row['task_id'] == previous['id']:
                    row.update({k: plan[k] for k in holdout.SETTINGS})
                    row.update(task_id=task['id'], effort=task['effort'],
                               sample_id=task['id'] + '/' + row['sample_id'][-2:])
        self.plan = plan
        report = json.loads(self.run_cli('--json'))
        self.assertEqual([t['requests'] for t in report['tasks']], [3, 12])
        self.plan['tasks'][0]['steps'] = ['first']
        self.assertEqual(json.loads(self.run_cli('--json')), report)

    def test_settings(self):
        for field, value in [('track', 'fixed'), ('track', 'replay'), ('source', 'synthetic'),
                             ('independent', False), ('manual', 'human'), ('effort', 'other'),
                             ('suite', 'other'), ('skill_version', 'other'), ('skill_sha256', '0'*64),
                             ('sample_id', '01'), ('sample_id', 'private-alpha/02'),
                             ('model', 'other'), ('task_id', 'other'), ('areas', ['B'])]:
            with self.subTest(field=field, value=value):
                data = deepcopy(self.data)
                data['samples'][0][field] = value
                self.invalid(data=data)
        for extra in (dict(track='replay'), dict(max_repairs=True), dict(max_repairs=2),
                      dict(runs=['01','02']), dict(tasks=[])):
            self.invalid(plan={**self.plan, **extra})
        self.rows[0].update(first_pass=False, repairs=2)
        self.invalid()

    def test_business_request_order_and_targets(self):
        for steps in [['start', 'manual1', 'first'], ['start', 'first', 'repair'],
                      ['first', 'first'], ['first', 'undo-second'], ['second']]:
            plan = deepcopy(self.plan)
            plan['tasks'][0]['steps'] = steps
            self.invalid(plan=plan)
        for key, value in [('target', 'second'), ('kind', 'change'), ('id', 'wrong')]:
            data = deepcopy(self.data)
            data['samples'][3]['steps'][2][key] = value
            self.invalid(data=data)
        self.rows[3]['steps'].reverse()
        self.invalid()

    def test_wrong_archive_missing_evidence_and_bad_json_are_private(self):
        self.run_cli('--private-argument', ok=False)
        self.run_cli('--lang', 'private-language', ok=False)
        self.run_cli('--json', ok=False, raw=b'{"private-key":1,"private-key":2}')
        self.run_cli('--json', ok=False, raw=b'private-broken')
        self.rows[0]['steps'][0]['evidence'] = ['private-missing']
        self.run_cli('--lang', 'zh-CN', ok=False)
        self.rows[0]['steps'][0]['evidence'] = ['private-evidence']
        (self.base / 'private-archive.zip').write_bytes(b'changed')
        self.run_cli('--json', ok=False)
        self.invalid()


if __name__ == '__main__':
    unittest.main()
