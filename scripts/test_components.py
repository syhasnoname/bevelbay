"""Run with python3 -B scripts/test_components.py. Mutations affect in-memory copies only."""
import unittest

from check_components import INDEX, SKILL, check, read_skill


class Components(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = read_skill(SKILL)

    def rejects(self, path, original, replacement, message, count=1):
        source = self.files[path]
        self.assertIn(original, source)
        changed = {**self.files, path: source.replace(original, replacement, count)}
        with self.assertRaisesRegex(ValueError, message):
            check(changed)

    def test_distributed_examples(self):
        self.assertGreater(check(self.files), 0)

    def test_missing_files(self):
        for path in (INDEX, 'assets/themes/cobaltxp/toolbar.css', 'assets/components/list.js',
                     'assets/examples/print-queue.html', 'assets/examples/mail-search.js',
                     'assets/examples/preferences-xp.html', 'assets/examples/preferences-xp.css',
                     'assets/themes/cobaltxp/icons.js', 'assets/themes/cobaltxp/menubar.css',
                     'assets/themes/cobaltxp/tree.css', 'assets/examples/navigation-xp.html'):
            with self.subTest(path=path):
                files = self.files.copy()
                del files[path]
                with self.assertRaises(ValueError):
                    check(files)

    def test_unsupported_theme_and_control(self):
        self.rejects(INDEX, 'Teal98 | CobaltXP', 'CobaltXP | Teal98', 'theme columns')
        self.rejects(INDEX, '`.rui98`', '`.rui98x`', 'root')
        self.rejects(INDEX, '`tree.css` | `tree.css`', '`tree.css` | —', 'omitted support')
        self.rejects(INDEX, '`menubar.css` | `menubar.css`', '`menubar.css` | `tree.css`', 'rui-theme-cobaltxp')
        self.rejects('assets/themes/cobaltxp/forms.css', '.rui-radio', '.missing-radio',
                     'rui-theme-cobaltxp', count=-1)
        self.rejects(INDEX, '`forms.css` | `forms.css`', '`forms.css` | —', 'omitted support')
        self.rejects('assets/themes/cobaltxp/tools.css', '.rui-theme-cobaltxp', '.rui98', 'mixed theme')

    def test_index_drift(self):
        with self.assertRaisesRegex(ValueError, 'single bilingual'):
            check({**self.files, 'references/components.zh-CN.md': self.files[INDEX]})
        row = next(r for r in self.files[INDEX].splitlines() if '`createTree`' in r)
        self.rejects(INDEX, row, row + '\n' + row, 'duplicate')
        self.rejects(INDEX, row, '', 'Missing component APIs')
        self.rejects(INDEX, '`createTree`', '`mountFiles`', 'example or helper API')
        self.rejects(INDEX, '`components/list.js`', '`components/tree.js`', 'required scripts')
        self.rejects(INDEX, '`icons.js` `components/desktop.js`', '`components/desktop.js`', 'required scripts')
        self.rejects(INDEX, 'Base | Base | 0', 'Base | Base | `components/list.js`', 'CSS-only')
        self.rejects(INDEX, '../assets/examples/files.html', '../assets/examples/index.html', 'Unlinked example')
        self.rejects(INDEX, '普通操作行](../assets/examples/bookmarks.html',
                     '普通操作行](../assets/examples/album-tool.html', 'must demonstrate')

    def test_duplicate_or_unnecessary_assets(self):
        self.rejects('assets/examples/navigation-xp.html', 'cobaltxp/icons.js',
                     'teal98/icons.js', 'provider for xpIcon|icon provider')
        self.rejects('assets/examples/navigation.html', 'teal98/icons.js',
                     'cobaltxp/icons.js', 'provider for icon|icon provider')
        page = 'assets/examples/print-queue.html'
        for tag in ('<script defer src="../components/list.js"></script>',
                    '<link rel="stylesheet" href="../themes/cobaltxp/theme.css">'):
            self.rejects(page, tag, tag + tag, 'duplicate')
        self.rejects(page, '<script defer', '<script defer src="../components/tree.js"></script>\n'
                     '<script defer', 'unexpected scripts')
        self.rejects(page, 'cobaltxp/collections.css', 'teal98/collections.css', 'CSS mismatch')
        self.rejects(page, 'class="rui-theme-cobaltxp"', 'class="rui98"', 'CSS mismatch')

    def test_example_order_and_dependencies(self):
        self.rejects('assets/examples/files-xp.html', ', iconProvider: ui.xpIcon', '', 'icon provider')
        self.rejects('assets/examples/index-xp.html', '<script src="inbox.js"></script>', '',
                     'missing provider for bayMail')
        self.rejects('assets/examples/index-xp.html', '<link rel="stylesheet" href="../themes/cobaltxp/tools.css">', '',
                     'CSS mismatch')
        self.rejects('assets/examples/index-xp.html', 'iconProvider: BevelBay.xpIcon, ', '',
                     'icon provider')
        self.rejects('assets/examples/index-xp.html', 'cobaltxp/desktop.css', 'teal98/theme.css',
                     'CSS mismatch')
        self.rejects('assets/examples/index-xp.html', 'cobaltxp/icons.js', 'teal98/icons.js',
                     'provider for xpIcon')
        page = 'assets/examples/bookmarks-xp.html'
        self.rejects(page, '<script defer src="../themes/teal98/icons.js"></script>', '', 'provider for icon')
        self.rejects(page, '<script defer src="../components/list.js"></script>', '', 'provider for createList')
        self.rejects(page, '<link rel="stylesheet" href="../themes/cobaltxp/collections.css">', '', 'CSS mismatch')
        for path, first, second, reason in (
                (page, 'theme.css', 'tools.css', 'load .*theme.css'),
                (page, 'tools.css', 'collections.css', 'tools before collections'),
                ('assets/examples/index.html', 'themes/teal98/icons.js', 'components/desktop.js', 'script order')):
            source = self.files[path]
            swapped = source.replace(first, '@@').replace(second, first).replace('@@', second)
            self.rejects(path, source, swapped, reason)

    def test_public_contracts(self):
        self.rejects('assets/components/list.js', 'ui.createList =', 'ui.createGrid =', 'unknown API')
        self.rejects('assets/components/tree.js', 'focus, destroy', 'focus', 'must expose destroy')
        self.rejects('assets/components/confirm.js', 'cancel.focus()', 'remove.focus()', 'default focus')
        for theme in ('teal98', 'cobaltxp'):
            self.rejects(f'assets/themes/{theme}/theme.css', '[aria-pressed="true"]',
                         '[data-pressed="true"]', 'pressed states', count=-1)


if __name__ == '__main__':
    unittest.main()
