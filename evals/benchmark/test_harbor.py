"""Offline recorder and evidence tests. Generated UI code is never executed here."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from build_harbor import CONTROLS, PROBE, snapshot
from capture import digest, manifest, tree
from evaluate_harbor import observations, validate_entry
from record_harbor import record, seed


class Harbor(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.work = self.root/'work'
        self.batch = self.root/'batch'
        self.batch.mkdir()
        (self.batch/'inputs.sha256').write_bytes(b'synthetic')
        stub = patch('record_harbor.inputs', return_value=(
            {'workers': ['first', 'second', 'third']}, {'bevelbay/LICENSE': b'test'}, '{workspace} '))
        stub.start()
        self.addCleanup(stub.stop)

    def capture(self, stage, **extra):
        record(self.batch, '01', stage, self.work, **extra)
        return self.batch/'runs/01'/stage

    def test_capture_order_and_identity(self):
        with self.assertRaises(ValueError):
            self.capture('list', reply='Missing start')
        start = self.capture('start')
        self.assertEqual(snapshot(self.batch,'01','start'), seed())
        with self.assertRaises(ValueError):
            self.capture('start')
        with self.assertRaises(ValueError):
            self.capture('list')
        first = self.capture('list', reply='First')
        self.assertIn(str(self.work.resolve()), (start/'prompt.txt').read_text())
        entry = json.loads((first/'entry.json').read_bytes())
        validate_entry(first/'entry.json', {'previous':digest((start/'entry.json').read_bytes())},
                       None, (start/'prompt.txt').read_text())
        with self.assertRaises(ValueError):
            validate_entry(first/'entry.json', {'previous':'changed'}, None, entry['request'])
        with self.assertRaises(ValueError):
            validate_entry(first/'entry.json', {}, None, entry['request']+' hint')
        with self.assertRaises(ValueError):
            self.capture('repair', reply='Try again')
        self.capture('repair', reply='Fixed', correction='Missing keyboard behavior')
        self.capture('manual1')
        self.assertEqual(tree(self.work/'site'), snapshot(self.batch,'control','control-manual1'))
        with self.assertRaises(ValueError):
            self.capture('repair', reply='Second', correction='Try again')

    def test_unscheduled_change(self):
        self.capture('start')
        first = self.capture('list', reply='First')
        (self.work/'site/extra').write_text('not part of the intervention')
        with self.assertRaises(ValueError):
            self.capture('manual1')
        (first/'site/extra').write_text('changed snapshot')
        with self.assertRaises(ValueError):
            snapshot(self.batch,'01','list')

    def test_control_mapping(self):
        for stage, name in CONTROLS.items():
            actual = snapshot(self.batch,'control',name)
            jsx = actual['src/Pickup.jsx']
            self.assertIn(b'<select', jsx)
            self.assertEqual(b'Choose a pickup point' in jsx, stage in ('copy','manual2','undo-list'))
            self.assertEqual(b'17:15' in jsx, stage in ('manual2','undo-list','undo-copy'))

    def test_browser_matrix(self):
        d = self.root/'observations'
        d.mkdir()
        (d/'site.sha256').write_bytes(manifest(seed()).encode())
        (d/'probe.sha256').write_text(digest(PROBE.read_bytes())+'\n')
        files = {'.vite/manifest.json':b'{}','index.html':b'host'}
        (d/'manifest.json').write_bytes(files['.vite/manifest.json'])
        (d/'prod.sha256').write_text(manifest(files))
        def check():
            (d/'files.sha256').write_bytes(manifest({k:v for k,v in tree(d).items()
                                                    if k!='files.sha256'}).encode())
            return observations(d,seed(),'list','Chromium 1')
        def rows(mode, widths):
            entries = [dict(mode=mode, stage='list',engine='chromium',version='1',
                            width=w,steps=[{}],resources=[{}],passed=False,
                            failure={'phase':'open1','reason':'wrong color'}) for w in widths]
            (d/(mode+'.jsonl')).write_text(''.join(json.dumps(e)+'\n' for e in entries))
        rows('dev',[1180,320])
        rows('prod',[320])
        with self.assertRaises(ValueError):
            check()
        rows('prod',[1180,1180])
        with self.assertRaises(ValueError):
            check()
        rows('prod',[1180,320])
        self.assertEqual(len(check()[0]),4)
        (d/'site.sha256').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            check()


if __name__ == '__main__':
    unittest.main()
