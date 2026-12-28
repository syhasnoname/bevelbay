"""Run with python3 -B scripts/test_components.py. Mutations affect in-memory copies only."""
import unittest

from check_components import INDEX, SKILL, check, read_skill


class Components(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = read_skill(SKILL)

    def rejects(self, path, original, replacement, message):
        source = self.files[path]
        self.assertIn(original, source)
        changed = {**self.files, path: source.replace(original, replacement, 1)}
        with self.assertRaisesRegex(ValueError, message):
            check(changed)

    def test_distributed_examples(self):
        self.assertGreater(check(self.files), 0)

    def test_missing_files(self):
        for path in (INDEX, 'assets/themes/cobaltxp/toolbar.css', 'assets/components/list.js',
                     'assets/examples/print-queue.html', 'assets/examples/mail-search.js'):
            with self.subTest(path=path):
                files = self.files.copy()
                del files[path]
                with self.assertRaises(ValueError):
                    check(files)

    def test_unsupported_theme_and_control(self):
        self.rejects(INDEX, 'Teal98 | CobaltXP', 'CobaltXP | Teal98', 'theme columns')
        self.rejects(INDEX, '`.rui98`', '`.rui98x`', 'root')
        self.rejects(INDEX, '`forms.css` | — | 0 | `.rui-radio`',
                     '`forms.css` | `forms.css` | 0 | `.rui-radio`', 'rui-theme-cobaltxp')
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
        self.rejects(INDEX, '`themes/teal98/icons.js` ', '', 'required scripts')
        self.rejects(INDEX, 'Base | Base | 0', 'Base | Base | `components/list.js`', 'CSS-only')
        self.rejects(INDEX, '../assets/examples/files.html', '../assets/examples/index.html', 'Unlinked example')
        self.rejects(INDEX, '普通操作行](../assets/examples/bookmarks.html',
                     '普通操作行](../assets/examples/bookmarks-xp.html', 'must demonstrate')

    def test_duplicate_or_unnecessary_assets(self):
        page = 'assets/examples/print-queue.html'
        for tag in ('<script defer src="../components/list.js"></script>',
                    '<link rel="stylesheet" href="../themes/cobaltxp/theme.css">'):
            self.rejects(page, tag, tag + tag, 'duplicate')
        self.rejects(page, '<script defer', '<script defer src="../components/tree.js"></script>\n'
                     '<script defer', 'unexpected scripts')
        self.rejects(page, 'cobaltxp/collections.css', 'teal98/collections.css', 'CSS mismatch')
        self.rejects(page, 'class="rui-theme-cobaltxp"', 'class="rui98"', 'CSS mismatch')

    def test_example_order_and_dependencies(self):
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
        self.rejects('assets/themes/cobaltxp/theme.css', '.rui-theme-cobaltxp {',
                     '.rui-theme-cobaltxp .rui-btn[aria-pressed="true"] {}\n.rui-theme-cobaltxp {',
                     'pressed states')


if __name__ == '__main__':
    unittest.main()
