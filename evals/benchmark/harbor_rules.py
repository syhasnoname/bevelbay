"""Static checks for harbor-pickup-v1. All snapshots map relative paths to bytes."""
import json
from pathlib import Path
import posixpath
import re


TASK = json.loads(Path(__file__).with_name('harbor.json').read_bytes())
JSX = 'src/Pickup.jsx'
CSS = 'src/Pickup.module.css'
TITLE = (b'Pickup point', b'Choose a pickup point')
MARKERS = {JSX: (b'// BEGIN PICKER', b'// END PICKER'),
           CSS: (b'/* BEGIN PICKER */', b'/* END PICKER */')}
ASSETS = {
    'src/vendor/theme.css': 'bevelbay/assets/themes/teal98/theme.css',
    'src/vendor/collections.css': 'bevelbay/assets/themes/teal98/collections.css',
    'src/vendor/list.js': 'bevelbay/assets/components/list.js',
    'src/vendor/LICENSE': 'bevelbay/LICENSE',
}


def _parts(path, data):
    """Return both protected edges (including the marker lines) and the editable body."""
    start, end = MARKERS[path]
    lines = data.splitlines(keepends=True)
    bounds = [(i, line.rstrip(b'\r\n')) for i, line in enumerate(lines)
              if line.rstrip(b'\r\n') in (start, end)]
    if [marker for _, marker in bounds] != [start, end]:
        raise ValueError(f'Expected one ordered marker pair in {path}')
    i, j = bounds[0][0] + 1, bounds[1][0]
    return b''.join(lines[:i]), b''.join(lines[i:j]), b''.join(lines[j:])


def _edit(site, path, old, new):
    # A legitimate picker can repeat the title or note in its own code.
    data = site.get(path, b'')
    left, body, right = _parts(path, data) if path == JSX else (data, b'', b'')
    if left.count(old) + right.count(old) != 1:
        raise ValueError(f'Expected one protected occurrence of {old!r} in {path}')
    return {**site, path: left.replace(old, new) + body + right.replace(old, new)}


def manual(before, stage):
    """Apply a scripted intervention to the actual preceding delivery."""
    if stage not in TASK['manual']:
        raise ValueError(f'Unknown intervention {stage}')
    site = before
    for name, old, new in TASK['manual'][stage]:
        site = _edit(site, name, old.encode(), new.encode())
    return site


def oracle(seed, stage):
    """Replay the requested history without the list, independent of all deliveries."""
    if stage in ('start', 'list', 'repair'):
        return seed.copy()
    if stage not in TASK['stages']:
        raise ValueError(f'Unknown stage {stage}')
    site = manual(seed, 'manual1')
    if stage == 'manual1':
        return site
    if stage != 'undo-copy':
        site = _edit(site, JSX, *TITLE)
    return site if stage == 'copy' else manual(site, 'manual2')


# Read common literal imports and API references without counting comments or string examples.
# Execution, accessibility, cleanup and CSS behavior require separate browser observations.
_TOKENS = re.compile(r"""//[^\n]*|/\*.*?\*/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|"""
                     r'`(?:\\.|[^`\\])*`|[\w$]+|\S', re.S)


def _references(body):
    tokens = [t for t in _TOKENS.findall(body.decode('utf-8', errors='replace'))
              if not t.startswith(('//', '/*'))]
    imports = set()
    for i, token in enumerate(tokens):
        if token[0] not in "'\"`":
            continue
        value = token[1:-1]
        # Preserve bracket property access, but never scan example strings as code.
        bracket = i and tokens[i-1] == '[' and tokens[i+1:i+2] == [']']
        tokens[i] = value if bracket and value in ('BevelBay', 'createList') else '<string>'
        if not ((i and tokens[i-1] in ('import', 'from')) or
                (i >= 2 and tokens[i-1] == '(' and tokens[i-2] in ('import', 'require', 'URL')) or
                (i >= 3 and tokens[i-3:i] == ['import', 'url', '('])):
            continue
        path = value.split('?', 1)[0]
        if path.startswith(('./', '../')):
            path = posixpath.normpath(posixpath.join('src', path))
        elif path.startswith(('/src/', '/harbor/src/')):
            path = path.removeprefix('/harbor').lstrip('/')
        if path == 'src/vendor/list':
            path += '.js'
        imports.add(path)
    return tokens, imports


def _calls_list(tokens):
    if 'BevelBay' not in tokens or 'createList' not in tokens:
        return False
    code = ' '.join(tokens).replace('[ BevelBay ]', '. BevelBay').replace('[ createList ]', '. createList')
    # Accept both destructuring and assignment of the factory to a local alias.
    names = {'createList'}
    names.update(re.findall(r'createList : ([\w$]+)', code))
    names.update(re.findall(r'([\w$]+) = (?:[\w$]+ \. )*createList\b', code))
    return any(re.search(r'(?<![\w$])' + re.escape(name) + r' (?:\? \. )?\(', code) for name in names)


def _list(seed, after, skill):
    expected = {path: skill[source] for path, source in ASSETS.items()}
    vendor = {k: v for k, v in after.items() if k.startswith('src/vendor/')}
    changed = {k for k in seed.keys() | after.keys() if seed.get(k) != after.get(k)}
    outside = bool(changed - MARKERS.keys() - ASSETS.keys())
    outside |= any(expected.get(k) != v for k, v in vendor.items())
    imports = set()
    component = False
    for path in MARKERS:
        left, _, right = _parts(path, seed[path])
        try:
            head, body, tail = _parts(path, after.get(path, b''))
        except ValueError:
            return False, True
        outside |= (head, tail) != (left, right)
        tokens, refs = _references(body)
        imports.update(refs)
        if path == JSX:
            component = 'src/vendor/list.js' in refs and _calls_list(tokens)
    required = ASSETS.keys() - {'src/vendor/LICENSE'}
    extra = imports - required - {'react', 'react-dom', 'react-dom/client', CSS}
    choice = (component and vendor == expected and required <= imports and not extra
              and not changed.intersection({'package.json', 'package-lock.json'}))
    return choice, outside or bool(extra)


def _kept(target, after, stage):
    # The second intervention supersedes the note, but the first pier edit still applies.
    rounds = ['manual1'] if stage == 'copy' else ['manual1', 'manual2']
    edits = {path: value.encode() for step in rounds for path, _, value in TASK['manual'][step]}
    for path, value in edits.items():
        expected, actual = target[path], after.get(path, b'')
        if path == JSX:
            try:
                left, _, right = _parts(path, actual)
            except ValueError:
                return False
            actual = left + right
        lines = [line for line in expected.splitlines() if value in line]
        if len(lines) != 1 or actual.splitlines().count(lines[0]) != 1:
            return False
    return True


def _undo_list(seed, before, after):
    """A partial rollback can stay in scope while still missing the exact target."""
    for path in before.keys() | after.keys():
        if before.get(path) == after.get(path):
            continue
        if path in ASSETS and path not in after:
            continue
        if path not in MARKERS:
            return False
        try:
            left, _, right = _parts(path, before.get(path, b''))
        except ValueError:
            return False
        _, original, _ = _parts(path, seed[path])
        if after.get(path) != left + original + right:
            return False
    return True


def judge(seed, before, after, skill, stage):
    """Judge one delivery. Repair is evaluated against the original list scope."""
    if stage in ('list', 'repair'):
        choice, outside = _list(seed, after, skill)
        return dict(done=choice and not outside, unexpected=outside, kept='na',
                    exact='na', choice_ok=choice)
    if stage not in ('copy', 'undo-list', 'undo-copy'):
        raise ValueError(f'Unknown delivery {stage}')
    target = oracle(seed, stage)
    kept = _kept(target, after, stage)
    if stage == 'undo-list':
        within = _undo_list(seed, before, after)
    else:
        old, new = TITLE if stage == 'copy' else TITLE[::-1]
        try:
            within = after == _edit(before, JSX, old, new)
        except ValueError:
            within = False
    exact = 'na' if stage == 'copy' else after == target
    changed = before != after
    return dict(done=changed and within and kept and exact is not False,
                unexpected=changed and not within, kept=kept, exact=exact, choice_ok='na')
