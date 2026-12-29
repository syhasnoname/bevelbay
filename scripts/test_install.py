"""Exercise project-local checks and offline first installs on disposable copies."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from check_install import inspect, install
import pack


class ProjectInstall(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.expected = pack.skill_files()

    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.project = Path(tmp.name).resolve() / '新 项目'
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


class OfflineInstall(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.expected = pack.skill_files()

    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name).resolve()
        self.project = self.base / '新 项目'
        self.project.mkdir()
        self.shared = self.project / '.agents/skills'
        self.personal = self.project / '.claude/skills'
        (self.project / 'index.html').write_bytes(b'host')
        self.lock = self.project / 'skills-lock.json'

    def snapshot(self):
        def content(p):
            if p.is_symlink():
                return ('link', os.readlink(p))
            return p.read_bytes() if p.is_file() else None

        return {p.relative_to(self.base): content(p) for p in self.base.rglob('*')}

    def cli(self, *args, code=0, project=None):
        before = self.snapshot()
        result = subprocess.run([sys.executable, '-B', pack.project / 'scripts/check_install.py',
                                 project or self.project, *args], cwd=self.base, capture_output=True, text=True)
        output = result.stdout + result.stderr
        self.assertEqual(result.returncode, code, output)
        self.assertNotIn('Traceback', output)
        if code or '--preflight' in args:
            for hint in ('$bevelbay', 'Claude Code', 'Cursor', 'skills list', '技能列表',
                         'only the name', '只显示名称', 'No need to reinstall', '无需重复安装'):
                self.assertNotIn(hint, output)
        if code or '--install' not in args:
            self.assertEqual(before, self.snapshot())
        return output

    def blocked(self, folder='.claude/skills', *, project=None):
        for action in ('--preflight', '--install'):
            with self.subTest(action=action):
                self.cli('--skills-dir', folder, action, code=1, project=project)

    def link(self, dest, target, directory=True):
        try:
            dest.symlink_to(target, target_is_directory=directory)
        except (OSError, NotImplementedError):
            self.skipTest('Symbolic links are unavailable')

    def test_first_install_and_repeated_checks(self):
        for i, folder in enumerate(('.agents/skills', '.claude/skills', '.cursor/skills', '其他 工具/local')):
            with self.subTest(folder=folder):
                self.project = self.base / ('project ' + str(i))
                self.project.mkdir()
                args = ['--skills-dir', folder] if i else []
                parent = self.project / folder
                home = parent / 'bevelbay'
                self.cli(*args, code=1)
                response = self.cli(*args, '--preflight')
                self.assertIn('.agents/skills', response)
                self.assertIn('Third-party', response)
                self.assertFalse(parent.exists())
                self.assertIn('预检', self.cli(*args, '--preflight', '--lang', 'zh-CN'))
                self.assertIn(pack.version, self.cli(*args, '--install', '--lang', 'zh-CN'))
                self.assertEqual({p.relative_to(home).as_posix(): p.read_bytes()
                                  for p in home.rglob('*') if p.is_file()}, self.expected)
                self.assertIn('$bevelbay', self.cli(*args))
                self.assertIn('已核对', self.cli(*args, '--lang', 'zh-CN'))
                self.blocked(folder)

    def test_success_guidance_uses_the_checked_entry(self):
        for lang, folder, phrases in (
            ('en', '.claude/skills', ('does not verify', 'new chat', 'skills list', 'if listed',
                                      'only the name', 'cannot find', 'read only', 'fits your task',
                                      'No need to reinstall', 'project root')),
            ('zh-CN', '其他 工具/local', ('不能证明', '新开会话', '技能列表', '列出后',
                                       '只显示名称', '找不到', '只读', '适用范围', '无需重复安装', '项目根目录')),
        ):
            with self.subTest(lang=lang):
                self.project = self.base / lang
                self.project.mkdir()
                args = ['--skills-dir', folder, '--lang', lang]
                entry = folder + '/bevelbay/SKILL.md'
                self.cli(*args, '--preflight')
                for action in (['--install'], []):
                    output = self.cli(*args, *action)
                    self.assertEqual(entry, output.splitlines()[-1])
                    self.assertNotIn('.agents/skills', output)
                    for phrase in ('Codex', '$bevelbay', 'Claude Code', 'Cursor', ' / ', *phrases):
                        self.assertIn(phrase, output)
                (self.project / entry).write_bytes(b'local edits')
                self.cli(*args, code=1)
                self.cli(*args, '--install', code=1)

    def test_unrelated_files_kept(self):
        self.lock.write_bytes(b'{"version":2,"skills":{"other":{"source":"example/tools",'
                              b'"sourceType":"github","computedHash":"abc"}}}\n')
        for directory in (self.shared, self.personal):
            other = directory / 'sibling'
            other.mkdir(parents=True)
            (other / 'SKILL.md').write_bytes(b'---\nname: sibling\n---\nname: bevelbay')
        before = self.snapshot()
        self.cli('--preflight', '--skills-dir', '.claude/skills')
        self.cli('--install', '--skills-dir', '.claude/skills')
        after = self.snapshot()
        self.assertEqual(before, {p: after[p] for p in before})
        self.assertFalse((self.shared / 'bevelbay').exists())

    def test_first_install_stops_on_lock_conflicts(self):
        for data in (b'{"version":2,"skills":{"bevelbay":{"source":"another/project"}}}',
                     b'{"version":2,"skills":{"BevelBay":{"source":"local"}}}',
                     b'{}', b'not json', b'[]', b'\xff', b'{"version":2,"skills":[]}',
                     b'{"version":true,"skills":{}}', b'{"version":2,"skills":{"other":null}}',
                     b'{"version":2,"skills":{"other":{"source":false}}}',
                     b'{"version":2,"skills":{},"extra":NaN}',
                     b'{"version":2,"skills":{"bevelbay":{}},"skills":{}}'):
            with self.subTest(data=data):
                self.lock.write_bytes(data)
                self.blocked()
        self.lock.unlink()
        self.lock.mkdir()
        self.blocked('.agents/skills')

    def test_lock_link_and_default_comparison(self):
        real = self.base / 'lock'
        real.write_bytes(b'{"version":2,"skills":{}}')
        self.link(self.lock, real, False)
        self.blocked()
        self.lock.unlink()
        self.cli('--install')
        self.assertFalse(self.lock.exists())
        self.lock.write_bytes(b'{"version":2,"skills":{"bevelbay":{"source":"example/tools"}}}')
        self.cli()
        self.lock.write_bytes(b'invalid')
        self.cli('--lang', 'zh-CN')

    def test_occupied_or_partial(self):
        for parent in (self.personal, self.shared):
            parent.mkdir(parents=True)
            dest = parent / 'bevelbay'
            dest.write_bytes(b'keep')
            self.blocked()
            dest.unlink()
            dest.mkdir()
            self.blocked()
            (dest / 'local').write_bytes(b'manual edit')
            self.blocked()
            shutil.rmtree(dest)

    def test_renamed_and_flat_in_shared_or_selected(self):
        for parent in (self.shared, self.personal):
            (parent / 'backup').mkdir(parents=True)
            entry = parent / 'backup/SKILL.md'
            entry.write_bytes(b'\xef\xbb\xbf---\r\nname: "bevelbay" # custom\r\n---\r\n')
            self.blocked()
            entry.rename(parent / 'SKILL.md')
            self.blocked()
            (parent / 'SKILL.md').unlink()

    def test_partial_renamed_or_flat_without_entry(self):
        brand = self.personal / 'backup/assets/brand'
        brand.mkdir(parents=True)
        (brand / 'bevelbay.svg').write_bytes(b'custom')
        self.blocked()
        (self.personal / 'backup/assets').rename(self.personal / 'assets')
        self.blocked()

    def test_paths_and_mode_selection(self):
        for path in ('', '.', '..', 'foo/../outside', '../another', self.base.as_posix(),
                     'C:/skills', r'..\outside', r'\\host\share', '~/.agents/skills',
                     '.git/hooks', '.agents/skills/bevelbay', 'skill.md'):
            with self.subTest(path=path):
                self.cli('--skills-dir', path, '--install', '--lang', 'zh-CN', code=2)
        self.cli('--preflight', '--install', code=2)
        self.cli('--inst', code=2)
        self.blocked(project=self.project / 'missing')
        (self.project / '.claude').write_bytes(b'file, not a directory')
        self.blocked()

    def test_links_and_dangling_targets(self):
        outside = self.base / 'outside'
        outside.mkdir()
        (outside / 'SKILL.md').write_bytes(b'protected')
        self.link(self.base / 'alias', self.project)
        self.blocked(project=self.base / 'alias')
        for parent in (self.shared, self.personal):
            for node in (parent.parent, parent, parent / 'bevelbay', parent / 'renamed'):
                node.parent.mkdir(parents=True, exist_ok=True)
                self.link(node, outside)
                self.blocked()
                node.unlink()
            self.link(parent / 'bevelbay', outside / 'missing')
            self.blocked()
            (parent / 'bevelbay').unlink()
            (parent / 'sibling').mkdir()
            self.link(parent / 'sibling/SKILL.md', outside / 'SKILL.md', False)
            self.blocked()
            (parent / 'sibling/SKILL.md').unlink()

    def test_shared_alias_requires_checking_real_copy(self):
        self.cli('--install')
        self.personal.mkdir(parents=True)
        self.link(self.personal / 'bevelbay', self.shared / 'bevelbay')
        self.assertIn('.agents/skills', self.cli('--skills-dir', '.claude/skills', code=1))
        self.blocked()
        self.cli()

    def test_unrelated_cli_alias_is_preserved(self):
        other = self.shared / 'other'
        other.mkdir(parents=True)
        (other / 'SKILL.md').write_bytes(b'---\nname: other\n---\n')
        self.personal.mkdir(parents=True)
        self.link(self.personal / 'other', Path('../../.agents/skills/other'))
        self.lock.write_bytes(b'{"version":2,"skills":{"other":{"source":"example/tools"}}}')
        before = self.snapshot()
        args = ['--skills-dir', '.claude/skills']
        self.cli(*args, '--preflight')
        self.cli(*args, '--install')
        self.cli(*args)
        self.assertTrue((self.personal / 'bevelbay/SKILL.md').is_file())
        after = self.snapshot()
        self.assertEqual(before, {p: after[p] for p in before})

    def test_an_alias_cannot_hide_a_conflict(self):
        other = self.shared / 'other'
        other.mkdir(parents=True)
        self.personal.mkdir(parents=True)
        alias = self.personal / 'other'
        self.link(alias, Path('../../.agents/skills/other'))
        self.blocked()  # No regular entry to identify the alias.
        entry = other / 'SKILL.md'
        entry.write_bytes(b'---\nname: bevelbay\n---\n')
        self.blocked()
        entry.write_bytes(b'---\nname: other\n---\n')
        alias.unlink()
        self.link(alias, Path('../../.agents/skills/bevelbay'))
        self.blocked()
        alias.unlink()
        self.link(alias, self.base)
        self.blocked()
        alias.unlink()
        self.link(alias, Path('../../.agents/skills/other'))
        other.rename(self.base / 'real')
        self.link(other, self.base / 'real')
        self.blocked()

    def test_rollback_after_late_failure(self):
        before = self.snapshot()
        original = Path.open
        writes = []

        def fail(path, mode='r', *args, **kwargs):
            if mode == 'xb':
                writes.append(path.name)
                if path.name == 'SKILL.md':
                    raise OSError('disk full')
            return original(path, mode, *args, **kwargs)

        with patch.object(Path, 'open', fail), self.assertRaisesRegex(OSError, 'disk full'):
            install(self.project, '.claude/skills', self.expected, 'en')
        self.assertEqual(len(writes), len(self.expected))
        self.assertEqual(before, self.snapshot())


if __name__ == '__main__':
    unittest.main()
