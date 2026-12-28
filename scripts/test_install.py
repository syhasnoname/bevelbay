"""Exercise the read-only install check against temporary, project-scoped copies."""
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
import unittest

from check_install import inspect
import pack


class ProjectInstall(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.expected = pack.skill_files()

    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.project = Path(tmp.name) / '新 项目'
        self.skills = self.project / '.agents' / 'skills'
        self.kit = self.skills / 'bevelbay'
        for key, content in self.expected.items():
            file = self.kit / key
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)

    def check(self, lang='en'):
        def snapshot():
            return {p.relative_to(self.project): p.read_bytes() if p.is_file() else None
                    for p in self.project.rglob('*')}

        before = snapshot()
        result = inspect(self.project, self.expected, lang)
        self.assertEqual(before, snapshot())
        return result

    def test_fresh_and_unrelated_project_files(self):
        self.assertFalse(self.check())
        (self.project / 'index.html').write_text('Local page')
        other = self.skills / 'other'
        other.mkdir()
        (other / 'SKILL.md').write_text('---\nname: other\n---\nname: bevelbay\n')
        (self.kit / 'notes.txt').write_bytes(b'keep me')
        self.assertFalse(self.check('zh-CN'))

    def test_absent(self):
        shutil.rmtree(self.skills)
        self.assertIn('.agents/skills/bevelbay/SKILL.md', self.check()[0])
        self.assertTrue(inspect(self.project / 'missing', self.expected))

    def test_nested(self):
        self.kit.rename(self.project / 'copy')
        self.kit.mkdir()
        (self.project / 'copy').rename(self.kit / 'bevelbay')
        self.assertIn('bevelbay/bevelbay/SKILL.md', self.check()[0])

    def test_flat(self):
        (self.kit / 'SKILL.md').rename(self.skills / 'SKILL.md')
        self.assertIn('.agents/skills/SKILL.md', self.check('zh-CN')[0])

    def test_duplicate(self):
        old = self.skills / 'previous'
        old.mkdir()
        (old / 'SKILL.md').write_text('---\nname: "bevelbay"\n---\n')
        self.assertIn('previous', self.check()[0])

    def test_changed_and_incomplete(self):
        (self.kit / 'assets/components/list.js').write_bytes(b'custom')
        (self.kit / 'agents/openai.yaml').unlink()
        actual = self.check('zh-CN')
        self.assertEqual(len(actual), 2)
        self.assertTrue(any('list.js' in error for error in actual))
        self.assertTrue(any('openai.yaml' in error for error in actual))

    def test_linked_assets(self):
        assets = self.kit / 'assets'
        dest = self.project / 'assets'
        assets.rename(dest)
        try:
            assets.symlink_to(dest, target_is_directory=True)
        except (OSError, NotImplementedError):
            self.skipTest('Directory links are unavailable')
        self.assertTrue(any('assets/components/list.js' in error for error in self.check()))


if __name__ == '__main__':
    unittest.main()
