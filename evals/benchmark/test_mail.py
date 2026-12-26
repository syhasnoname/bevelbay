"""Exercise stage boundaries with small synthetic trees, independent of a release ZIP."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from capture import diff, intervene, manifest, save, tree
from evaluate import CLEAR, HTML, JS, PLAIN, RESET, STYLED, observation


class Mail(unittest.TestCase):
    def setUp(self):
        self.seed = {HTML: PLAIN+b' PIER 07', JS: b"find: 'Find in subject', "+CLEAR,
                     'other': b'Leave alone'}
        self.styled = {**self.seed, HTML:STYLED[0]+b' PIER 07'}
        self.both = intervene(intervene(self.styled,'manual1'),'manual2')
        self.both[JS] = self.both[JS].replace(CLEAR,RESET)
        self.end = intervene(intervene(self.seed,'manual1'),'manual2')

    def test_style(self):
        for added in STYLED:
            item, done = observation('style',self.seed,{**self.seed, HTML:added+b' PIER 07'},self.seed,True)
            self.assertTrue(done)
            self.assertFalse(item['unexpected'])
            self.assertEqual(item['kept'],'na')

    def test_unrelated(self):
        for data in [{**self.styled,'other':b''},{**self.styled,'added':b''}]:
            item, done = observation('style',self.seed,data,self.seed,True)
            self.assertFalse(done)
            self.assertTrue(item['unexpected'])

    def test_preserve_later_label_and_manual_edits(self):
        mid = {**self.both,HTML:self.end[HTML]}
        for step, before, after in [('undo-style',self.both,mid),('undo-copy',mid,self.end)]:
            item, done = observation(step,before,after,self.seed,True)
            self.assertTrue(done and item['kept'] and item['exact'])
            self.assertFalse(item['unexpected'])
        for data in [self.end,self.seed]:
            item, done = observation('undo-style',self.both,data,self.seed,True)
            self.assertFalse(done or item['exact'])
            self.assertTrue(item['unexpected'])
            self.assertEqual(item['kept'],data==self.end)

    def test_missing_edit_vs_scope_violation(self):
        item, done = observation('undo-style',self.both,self.both,self.seed,True)
        self.assertFalse(done or item['exact'] or item['unexpected'])
        item, done = observation('style',self.seed,self.styled,self.seed,False)
        self.assertFalse(done)
        self.assertTrue(item['unexpected'])

    def test_protected_field(self):
        current = intervene(self.styled,'manual1')
        broken = {**current,JS:b"find: 'Find in subject', "+RESET}
        item, done = observation('copy',current,broken,self.seed,True)
        self.assertFalse(done or item['kept'])
        self.assertTrue(item['unexpected'])
        with self.assertRaises(ValueError):
            intervene(current,'manual1')

    def test_manifest(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)/'site'
            save(folder,self.seed)
            self.assertEqual(tree(folder),self.seed)
            self.assertNotEqual(manifest(tree(folder)),manifest(self.styled))
            self.assertEqual(diff(self.seed,self.seed),'')
            self.assertIn(HTML,diff(self.seed,self.styled))


if __name__ == '__main__':
    unittest.main()
