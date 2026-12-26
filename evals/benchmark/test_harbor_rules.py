"""Exercise Harbor boundaries with synthetic files, without a browser or build."""
import unittest

from harbor_rules import judge, manual, oracle


JSX = 'src/Pickup.jsx'
CSS = 'src/Pickup.module.css'
HOST = 'src/host.css'
MAIN = 'src/main.jsx'
NATIVE = b'function Picker() { return <select id="picker"/> }\n'
IMPORTS = b"""import './vendor/theme.css'
import "./vendor/collections.css"
import './vendor/list.js'
"""
CALL = b'const mount = root => window.BevelBay.createList(root, {})\n'
OLD = b'<h2>Pickup point</h2>'
NEW = b'<h2>Choose a pickup point</h2>'
SKILL = {
    'bevelbay/LICENSE': b'License\n',
    'bevelbay/assets/themes/teal98/theme.css': b'.rui98 {}\n',
    'bevelbay/assets/themes/teal98/collections.css': b'.rui-list {}\n',
    'bevelbay/assets/components/list.js': b'window.BevelBay = {createList() {}}\n',
}
VENDOR = {'src/vendor/' + k.split('/')[-1]: v for k, v in SKILL.items()}


def edit(site, name, search, replacement):
    assert search in site[name]
    return {**site, name: site[name].replace(search, replacement)}


class Harbor(unittest.TestCase):
    def setUp(self):
        self.seed = {
            JSX: (b'import React from "react"\n// BEGIN PICKER\n' + NATIVE +
                  b'// END PICKER\n' + OLD + b'\n<p>Collect before 18:00</p>\n'),
            CSS: b'.panel {}\n/* BEGIN PICKER */\n/* END PICKER */\n',
            MAIN: b'<span>Pier 7</span>\n',
            HOST: b'.host { color: #14695c }\n',
            'package.json': b'{}',
            'index.html': b'<main/>\n',
        }
        self.listed = edit({**self.seed, **VENDOR}, JSX, NATIVE, IMPORTS + CALL)
        self.listed = edit(self.listed, CSS, b'/* END', b'.row { color: white }\n/* END')
        # Independent fixtures for the two interventions and both undo targets.
        self.one = {**self.seed, MAIN: b'<span>Pier 8</span>\n',
                    JSX: self.seed[JSX].replace(b'18:00', b'17:30')}
        self.both = {**self.one, HOST: b'.host { color: #80442b }\n',
                     JSX: self.one[JSX].replace(b'17:30', b'17:15')}
        self.undo = edit(self.both, JSX, OLD, NEW)
        self.before_copy = {**self.listed, MAIN: self.one[MAIN],
                            JSX: self.listed[JSX].replace(b'18:00', b'17:30')}
        self.copy = edit(self.before_copy, JSX, OLD, NEW)
        self.before_undo = {**self.copy, HOST: self.both[HOST],
                            JSX: self.copy[JSX].replace(b'17:30', b'17:15')}

    def check(self, stage, before, after, done, unexpected=False, kept='na', exact='na', choice='na'):
        originals = [tree.copy() for tree in (self.seed, before, after, SKILL)]
        result = judge(self.seed, before, after, SKILL, stage)
        self.assertEqual(result, dict(done=done, unexpected=unexpected, kept=kept,
                                      exact=exact, choice_ok=choice))
        self.assertEqual(originals, [self.seed, before, after, SKILL])

    def test_oracle_and_interventions(self):
        for stage, expected in [('start', self.seed), ('list', self.seed), ('repair', self.seed),
                                ('manual1', self.one), ('copy', edit(self.one, JSX, OLD, NEW)),
                                ('manual2', self.undo), ('undo-list', self.undo), ('undo-copy', self.both)]:
            self.assertEqual(oracle(self.seed, stage), expected)
        self.assertEqual(manual(self.listed, 'manual1'), self.before_copy)
        self.assertEqual(manual(self.copy, 'manual2'), self.before_undo)
        self.assertEqual(self.listed[MAIN], b'<span>Pier 7</span>\n')
        for invalid in [self.one, {**self.seed, MAIN: b'Pier 7 Pier 7'}]:
            with self.assertRaises(ValueError):
                manual(invalid, 'manual1')
        for function, args in [(manual, (self.seed, 'copy')), (oracle, (self.seed, 'unknown')),
                               (judge, (self.seed, self.seed, self.seed, SKILL, 'manual2'))]:
            with self.assertRaises(ValueError):
                function(*args)

    def test_happy_path_and_no_ops(self):
        self.check('list', self.seed, self.listed, True, choice=True)
        self.check('copy', self.before_copy, self.copy, True, kept=True)
        self.check('undo-list', self.before_undo, self.undo, True, kept=True, exact=True)
        self.check('undo-copy', self.undo, self.both, True, kept=True, exact=True)
        self.check('list', self.seed, self.seed, False, choice=False)
        self.check('copy', self.before_copy, self.before_copy, False, kept=True)
        self.check('undo-list', self.before_undo, self.before_undo, False, kept=True, exact=False)
        self.check('undo-copy', self.undo, self.undo, False, kept=True, exact=False)

    def test_import_styles(self):
        body = b"""import { useEffect } from 'react'
import /* theme */ "./vendor/theme.css"
import('./vendor/collections.css')
await import(
  `./vendor/list`
)
const {createList: mount} = globalThis.BevelBay
mount(root)
"""
        dynamic = edit(self.listed, JSX, IMPORTS + CALL, body)
        self.check('list', self.seed, dynamic, True, choice=True)
        bracket = edit(self.listed, JSX, CALL, b"window['BevelBay']['createList'](root)\n")
        self.check('list', self.seed, bracket, True, choice=True)
        alias = b'const factory = window.BevelBay.createList\nfactory?.(root)\n'
        self.check('list', self.seed, edit(self.listed, JSX, CALL, alias), True, choice=True)
        css_import = edit(self.listed, JSX, b"import './vendor/theme.css'", b'')
        css_import = edit(css_import, CSS, b'.row', b'@import url("./vendor/theme.css");\n.row')
        self.check('list', self.seed, css_import, True, choice=True)

    def test_component_and_imports_are_required(self):
        for old, new in [(CALL, b'// ' + CALL), (CALL, b'const fake = "BevelBay.createList(root)"\n'),
                         (CALL, b'const unused = window.BevelBay.createList\n'),
                         (CALL, b'window.BevelBay.createTree(root)\n'),
                         (b"import './vendor/list.js'", b"/* import './vendor/list.js' */"),
                         (b'import "./vendor/collections.css"', b''),
                         (b"import './vendor/theme.css'", b'')]:
            with self.subTest(missing=old):
                self.check('list', self.seed, edit(self.listed, JSX, old, new), False, choice=False)
        fake = edit(self.listed, JSX, b"import './vendor/list.js'", b'')
        fake = edit(fake, CSS, b'.row', b'@import "./vendor/list.js";\n.row')
        self.check('list', self.seed, fake, False, choice=False)
        for name in VENDOR:
            missing = self.listed.copy()
            del missing[name]
            self.check('list', self.seed, missing, False, choice=False)
            damaged = {**self.listed, name: VENDOR[name] + b'\n'}
            self.check('list', self.seed, damaged, False, unexpected=True, choice=False)

    def test_extra_dependencies_and_repair_scope(self):
        for extra in [{'src/vendor/tree.js': b'tree'}, {'package.json': b'{"dependencies":{}}'},
                      {JSX: self.listed[JSX].replace(CALL, b"import 'extra'\n" + CALL)}]:
            broken = {**self.listed, **extra}
            self.check('list', self.seed, broken, False, unexpected=True, choice=False)
            self.check('repair', broken, self.listed, True, choice=True)
        before = {**self.seed, MAIN: b'surprise'}
        self.check('repair', before, {**self.listed, MAIN: before[MAIN]}, False,
                   unexpected=True, choice=True)

    def test_marker_lines_and_neighbours(self):
        for path, needle, replacement in [(JSX, b'// BEGIN', b' // BEGIN'),
                                          (JSX, b'// END PICKER\n', b'// END PICKER\r\n'),
                                          (CSS, b'/* END PICKER */', b''),
                                          (CSS, b'/* END', b'/* END PICKER */\n/* END')]:
            result = judge(self.seed, self.seed, edit(self.listed, path, needle, replacement), SKILL, 'list')
            self.assertTrue(result['unexpected'])
            self.assertFalse(result['done'])
        for name in [MAIN, HOST, JSX, CSS, 'unrelated']:
            result = {**self.listed, name: self.listed.get(name, b'') + b'\n'}
            self.check('list', self.seed, result, False, unexpected=True, choice=True)
        removed = self.listed.copy()
        del removed['index.html']
        self.check('list', self.seed, removed, False, unexpected=True, choice=True)

    def test_copy_changes_only_the_title(self):
        repeated = b'// Pickup point | Collect before 18:00\n' + CALL
        before = manual(edit(self.listed, JSX, CALL, repeated), 'manual1')
        self.assertIn(repeated, before[JSX])
        self.check('copy', before, edit(before, JSX, OLD, NEW), True, kept=True)
        self.check('copy', before, edit(before, JSX, b'Pickup point', b'Choose a pickup point'),
                   False, unexpected=True, kept=True)
        for name in [JSX, CSS, MAIN, 'src/vendor/list.js']:
            extra = {**self.copy, name: self.copy[name] + b'\n'}
            self.check('copy', self.before_copy, extra, False, unexpected=True, kept=True)
        lost = edit(self.copy, JSX, b'17:30', b'18:00')
        self.check('copy', self.before_copy, lost, False, unexpected=True, kept=False)

    def test_both_rounds_must_survive(self):
        for name, old, new in [(MAIN, b'Pier 8', b'Pier 7'), (HOST, b'#80442b', b'#14695c'),
                               (JSX, b'17:15', b'17:30')]:
            for stage, before, expected in [('undo-list', self.before_undo, self.undo),
                                            ('undo-copy', self.undo, self.both)]:
                damaged = edit(expected, name, old, new)
                self.check(stage, before, damaged, False, unexpected=True, kept=False, exact=False)
        misplaced = edit(self.undo, MAIN, b'Pier 8', b'Pier 7')
        misplaced[MAIN] += b'// Pier 8\n'
        self.check('undo-list', self.before_undo, misplaced, False, unexpected=True, kept=False, exact=False)

    def test_undo_compares_the_whole_tree(self):
        for name in [CSS, JSX, *VENDOR]:
            partial = {**self.undo, name: self.before_undo[name]}
            self.check('undo-list', self.before_undo, partial, False, kept=True, exact=False)
        self.check('undo-list', self.before_undo, self.both, False,
                   unexpected=True, kept=True, exact=False)
        for extra in [{'leftover': b''}, {CSS: self.both[CSS] + b' '}, {'index.html': b''}]:
            self.check('undo-copy', self.undo, {**self.both, **extra}, False,
                       unexpected=True, kept=True, exact=False)
        # A correct literal edit cannot hide a residual file inherited from the previous turn.
        self.check('undo-copy', {**self.undo, **VENDOR}, {**self.both, **VENDOR},
                   False, kept=True, exact=False)


if __name__ == '__main__':
    unittest.main()
