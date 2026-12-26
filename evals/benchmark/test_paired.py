"""Synthetic pair records exercise the real-input validator. No user data."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

import paired
import score


class Pairs(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.base = Path(folder.name).resolve()
        conditions = self.base / 'private-conditions'
        conditions.write_bytes(b'same requested control, state and host')
        self.plan = dict(suite='private-suite', model='private-model', runs=['01', '02', '03'], max_repairs=1,
                         tasks=[dict(id='private-task', track='fixed', areas=['C'], effort='private-effort',
                                     conditions_sha256=score.file_digest(conditions))])
        self.args = []
        for side, flags in [('baseline', [False, True, True]), ('candidate', [True, False, True])]:
            archive = self.base / (side + '.zip')
            with ZipFile(archive, 'w') as z:
                z.writestr('example/SKILL.md', side)
            self.plan[side] = dict(skill_version='private-' + side, skill_sha256=score.file_digest(archive))
            rows = []
            for run, ok in zip(self.plan['runs'], flags):
                rows.append(dict(source='real', track='fixed', areas=['C'], suite=self.plan['suite'],
                                 task_id='private-task', sample_id='private-task/' + run, session_id=side + run,
                                 independent=True, model='private-model', effort='private-effort', manual='none',
                                 skill_zip=archive.name, **self.plan[side], first_pass=ok, choice_ok=True,
                                 repairs=int(not ok), final_pass=True, evidence=[conditions.name],
                                 steps=[dict(id='first', kind='change', kept='na', exact='na',
                                             unexpected=not ok, evidence=[conditions.name])]))
            self.args.append((dict(schema=1, samples=rows), self.base))
        self.new = self.args[1][0]['samples']

    def result(self):
        return paired.compare(self.plan, *self.args)

    def test_match_by_id_and_keep_opposite_outcomes(self):
        self.new.reverse()
        task, = self.result()['tasks']
        self.assertEqual(task['counts'], dict(improved=1, regressed=1, both_pass=1, both_fail=0))
        self.assertEqual(task['candidate'], dict(first_pass=2, final_pass=3, repairs=1, choice_ok=3, unexpected=1))
        self.assertEqual(task['pairs'][0]['outcome'], 'improved')

    def test_two_failures_with_different_repairs(self):
        self.new[0].update(first_pass=False, repairs=0, final_pass=False)
        self.assertEqual(self.result()['tasks'][0]['counts']['both_fail'], 1)

    def test_mismatched_records(self):
        sample = self.new[0]
        for field, value in [('session_id','baseline01'), ('sample_id','private-task/02'), ('effort','other'),
                             ('model','other'), ('track','holdout'), ('areas',['G']), ('first_pass',None),
                             ('manual','human'), ('choice_ok','na'), ('source','synthetic'), ('repairs',2),
                             ('skill_version','different'), ('evidence',['candidate.zip'])]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.new[0] = dict(sample, **{field:value})
                self.result()
        self.new[0] = sample
        self.new.pop()
        with self.assertRaises(ValueError):
            self.result()

    def test_duplicate_or_unexpected_step(self):
        row = self.new[0]
        row['steps'][0]['unexpected'] = True
        with self.assertRaises(ValueError):
            self.result()
        row['steps'][0]['unexpected'] = False
        row['steps'].append(dict(row['steps'][0], id='extra'))
        with self.assertRaises(ValueError):
            self.result()

    def test_identical_packages_and_condition_drift(self):
        baseline = self.plan['baseline']
        self.plan['baseline'] = deepcopy(self.plan['candidate'])
        with self.assertRaises(ValueError):
            self.result()
        self.plan['baseline'] = baseline
        (self.base / 'private-conditions').write_bytes(b'different starting layout')
        with self.assertRaises(ValueError):
            self.result()

    def test_private_output_and_rejected_package(self):
        paths = []
        for i, value in enumerate([self.plan, self.args[0][0], self.args[1][0]]):
            paths.append(self.base / ('private-' + str(i)))
            paths[-1].write_text(json.dumps(value))
        def run(*options):
            p = subprocess.run([sys.executable, '-B', paired.__file__, *paths, *options], capture_output=True)
            self.assertNotIn(b'private-', p.stdout + p.stderr)
            self.assertNotIn(str(self.base).encode(), p.stdout + p.stderr)
            return p
        self.assertEqual(json.loads(run('--json').stdout), self.result())
        self.assertIn('改善', run('--lang', 'zh-CN').stdout.decode())
        self.assertIn(b'Regressed', run().stdout)
        (self.base / 'candidate.zip').write_bytes(b'wrong file')
        result = run('--json')
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(result.stdout)


if __name__ == '__main__':
    unittest.main()
