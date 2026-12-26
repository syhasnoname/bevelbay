"""Test the capture command on a local substitute package without counting an AI trial."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import generation as gen
import record_apps as app
from regression import compare


class Recording(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.work = root/'working'
        self.batch = root/'evidence'
        self.folder = self.batch/'runs/prints/01'
        package = root/'input.zip'
        with ZipFile(package,'w') as z:
            z.writestr('bevelbay/SKILL.md','test only')
        spec = gen.read(gen.TASK_FILE)
        spec['skill_sha256'] = gen.file_digest(package)
        task = root/'task.json'
        task.write_text(json.dumps(spec))
        for module in (app,gen):
            mock = patch.object(module,'TASK_FILE',task)
            mock.start()
            self.addCleanup(mock.stop)
        env = root/'env.json'
        env.write_text(json.dumps(dict(suite='test',model='fixture',effort='test',tool='test',
            isolation='fixture',browser='fixture',tasks=['prints','sounds'],runs=gen.RUNS,
            manual='none',languages=['en','zh-CN'],widths=[1180,320],max_repairs=1)))
        prefix = root/'prefix.txt'
        prefix.write_text('Build here. ')
        self.note = root/'reply.txt'
        self.note.write_text('Synthetic reply')
        with redirect_stdout(StringIO()):
            app.initialize(self.batch,package,env,prefix)
            app.record(self.batch,'prints','01','start',self.work)

    def record(self, stage, **kw):
        with redirect_stdout(StringIO()):
            app.record(self.batch,'prints','01',stage,self.work,self.note,**kw)

    def test_review_requires_explicit_decisions(self):
        page = self.work/'site/index.html'
        page.write_text('draft')
        self.record('first')
        page.write_text('revision')
        self.record('repair',correction=self.note)
        out=StringIO()
        with redirect_stdout(out):
            app.template(self.batch,'prints','01')
        review=json.loads(out.getvalue())
        self.assertIsNone(review['independent'])
        self.assertIsNone(review['repair']['checks']['initial'])
        self.assertEqual(review['first']['entry_sha256'],gen.read(self.folder/'repair/entry.json')['previous'])
        self.assertEqual((self.folder/'first/site/index.html').read_text(),'draft')
        self.assertEqual((self.folder/'repair/site/index.html').read_text(),'revision')

    def test_duplicate_and_out_of_order(self):
        with self.assertRaises(OSError):
            self.record('repair',correction=self.note)
        self.record('first')
        with self.assertRaises(ValueError):
            self.record('first')
        with self.assertRaises(ValueError):
            app.record(self.batch,'prints','02','start',self.batch/'working')

    def test_frozen_report(self):
        compare(b'Synthetic reply',self.note)
        with self.assertRaises(ValueError):
            compare(b'changed',self.note)
        self.assertEqual(self.note.read_bytes(),b'Synthetic reply')


if __name__=='__main__':
    unittest.main()
