"""Check the bilingual Markdown index against local component sources and example pages."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import posixpath
import re
import sys

SKILL = Path(__file__).resolve().parents[1] / 'skills' / 'bevelbay'
INDEX = 'references/components.md'
MEMBER = r'\b(?:ui|BevelBay)\.(\w+)'
EXPORT = MEMBER + r'\s*=(?!=)'
CODE = re.compile(r'`([^`]+)`')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_skill(folder):
    files = {}
    for pattern in ('LICENSE', 'references/*.md', 'assets/**/*.css', 'assets/**/*.js', 'assets/examples/*.html'):
        for path in folder.glob(pattern):
            files[path.relative_to(folder).as_posix()] = path.read_text(encoding='utf-8')
    return files


def local(parent, ref):
    return posixpath.normpath(posixpath.join(posixpath.dirname(parent), ref))


def unique(items, label):
    require(len(items) == len(set(items)), f'{label}: duplicate entry in {items}')


def tokens(cell, row):
    result = CODE.findall(cell)
    require(result and ' '.join(f'`{s}`' for s in result) == cell, f'{row}: invalid cell {cell}')
    unique(result, row)
    return result


def public_rows(doc, assets, providers):
    # The two theme declarations define the order of the CSS columns.
    themes = {}
    for name, root, path, link in re.findall(
            r'^\- \*\*(\w+)\*\* · `(\.rui[\w-]+)` · \[([^\]]+)\]\(([^)]+)\)', doc, re.M):
        require(name not in themes and path == f'themes/{name.lower()}/theme.css'
                and link == '../assets/' + path and path in assets, f'{name}: invalid base {link}')
        require(re.search(re.escape(root) + r'\s*\{', assets[path]), f'{path}: root {root}')
        themes[name] = (root, path)
    require(set(themes) == {'Teal98', 'CobaltXP'}, 'Expected both theme declarations')
    unique([root for root, _ in themes.values()], 'theme roots')

    sheets = {p: re.sub(r'/\*.*?\*/', '', s, flags=re.S) for p, s in assets.items()
              if p.endswith('.css') and not p.startswith('examples/')}
    selectors = {p: set(re.findall(r'\.rui[\w-]+', s)) for p, s in sheets.items()}
    directories = {posixpath.dirname(base): root for root, base in themes.values()}
    for path, classes in selectors.items():
        scope = classes.intersection(directories.values())
        require(len(scope) == 1, f'{path}: missing or mixed theme roots')
        if path.startswith('themes/'):
            require(directories.get(posixpath.dirname(path)) in scope,
                    f'{path}: wrong theme root')

    rows = [[s.strip() for s in line[1:-1].split('|')] for line in doc.splitlines() if line.startswith('|')]
    require(len(rows) > 2 and all(len(r) == 6 for r in rows)
            and rows[0][1:3] == list(themes), 'Invalid table or theme columns')
    unique([r[0] for r in rows[2:]], 'component rows')
    entries = set()
    rules = {}
    for label, first, second, js, entry, notes in rows[2:]:
        link = re.fullmatch(r'\[([^\]]+)\]\(\.\./assets/(examples/[\w-]+\.html)\)', label)
        require(link, f'Expected a local example link: {label}')
        need, example = link.groups()
        for text in [need, notes]:
            require(re.search('[A-Za-z]', text) and re.search(r'[\u4e00-\u9fff]', text),
                    f'{need}: bilingual text required')
        keys = tokens(entry, need)
        require(entries.isdisjoint(keys), f'{need}: duplicate class or API')
        entries.update(keys)
        classes = {k for k in keys if k.startswith('.')}
        methods = [k for k in keys if k not in classes]
        require(len(methods) <= 1, f'{need}: specify one component per row')
        api = methods[0] if methods else None
        scripts = [] if js == '0' else tokens(js, need)
        if api:
            require(api in providers, f'{need}: unknown API {api}')
            script = providers[api]
            require(script.startswith('components/'), f'{need}: example or helper API')
            # Optional page localization is independent of the core desktop.
            uses = set(re.findall(MEMBER, assets[script])) - {api}
            require(uses <= providers.keys(), f'{script}: missing providers {sorted(uses - providers.keys())}')
            dependencies = {providers[k] for k in uses if not providers[k].startswith('locales/')}
            if api == 'createDesktop':
                # The default provider is Teal98. XP supplies a separate callback.
                require('icon' in uses and 'iconProvider' in assets[script],
                        f'{script}: desktop requires its icon provider')
                dependencies.remove(providers['icon'])
                dependencies.add('icons.js')
            require(scripts and scripts[-1] == script and set(scripts[:-1]) == dependencies,
                    f'{need}: required scripts before {script}: {sorted(dependencies)}')
            if api.startswith('create'):
                classes.add('.rui-' + api[6:].lower())
                require(re.search(r'\bdestroy\s*[,}]', assets[script]), f'{script}: instance must expose destroy')
            elif api == 'confirmAction':
                require('cancel.focus()' in assets[script] and 'dialog.showModal()' in assets[script],
                        f'{script}: check default focus and native modal')
        else:
            require(not scripts, f'{need}: CSS-only row has scripts')
        require(classes and (first, second) != ('—', '—'), f'{need}: missing class or coverage')
        for (root, base), cell in zip(themes.values(), (first, second)):
            matches = {p for p, names in selectors.items() if root in names and classes <= names}
            if api:
                matches.discard(base)
            elif base in matches:
                matches = {base}
            if cell == '—':
                require(not matches, f'{need}: omitted support in {matches}')
                continue
            path = base if cell == 'Base' else tokens(cell, need)[0]
            require(cell in ('Base', f'`{path}`'), f'{need}: expected a single stylesheet')
            if '/' not in path:
                path = local(base, path)
            require(matches == {path}, f'{need}: {root} expected {path}, found {sorted(matches)}')
            sources = [local(base, p) if p == 'icons.js' else p for p in scripts]
            require(set(sources) <= assets.keys(), f'{need}: missing theme scripts')
            rules.setdefault(root, []).append((classes, api, path, sources, example))

    expected = {k for k, p in providers.items() if p.startswith('components/')}
    require(expected <= entries, f'Missing component APIs: {sorted(expected - entries)}')
    indexed = entries | set(directories.values()) | {'.rui-desktop'}
    for path, names in selectors.items():
        if posixpath.basename(path) in ('theme.css', 'forms.css', 'tools.css'):
            missing = names - indexed
            require(not missing, f'{path}: unlisted controls {sorted(missing)}')
    covered = {path for group in rules.values() for _, _, path, _, _ in group}
    require(covered == sheets.keys(), f'Unlisted CSS: {sorted(sheets.keys() - covered)}')
    # A toolbar alone cannot supply a state for an ordinary toggle.
    pressed = '.rui-btn[aria-pressed="true"]'
    teal, xp = themes['Teal98'][1], themes['CobaltXP'][1]
    require(pressed in sheets[teal] and pressed in sheets[xp]
            and '.rui-toolbar > button' + pressed in sheets[local(xp, 'toolbar.css')],
            'Recheck ordinary vs toolbar pressed states')
    return rules


class Page(HTMLParser):
    def __init__(self, name, html):
        super().__init__()
        self.classes = set()
        self.styles = []
        self.scripts = []
        self.name = name
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.classes.update('.' + x for x in (a.get('class') or '').split())
        if tag == 'link' and a.get('rel') == 'stylesheet':
            require(a.get('href'), f'{self.name}: missing stylesheet path')
            self.styles.append(local(self.name, a['href']))
        if tag == 'script' and 'src' in a:
            require(a['src'], f'{self.name}: missing script path')
            require('async' not in a and 'type' not in a, f'{self.name}: expected ordered classic scripts')
            self.scripts.append(local(self.name, a['src']))


def check_example(name, assets, providers, rules):
    html = assets[name]
    page = Page(name, html)
    paths = page.styles + page.scripts
    unique(paths, name)
    for group, suffix in [(page.styles, '.css'), (page.scripts, '.js')]:
        app = False
        for p in group:
            require(p in assets and p.endswith(suffix), f'{name}: missing or invalid {p}')
            require(not app or p.startswith('examples/'), f'{name}: load {p} before app files')
            app = p.startswith('examples/')
    source = '\n'.join([html] + [assets[p] for p in page.scripts if p.startswith('examples/')])
    used = set(re.findall(MEMBER, source))
    roots = page.classes.intersection(rules)
    require(len(roots) == 1, f'{name}: expected one initial theme')
    # App templates can introduce components not present in the initial HTML.
    for names in re.findall(r'\bclass="([^"]+)"', source):
        page.classes.update('.' + x for x in names.split() if x.startswith('rui-'))
    if ('createDesktop' in used or 'mountFiles' in used) and '.rui-theme-cobaltxp' in roots:
        require(re.search(r'\biconProvider:\s*(ui|BevelBay)\.xpIcon\b', source),
                f'{name}: pass the XP icon provider to the desktop or file manager')
    # Shared example code can select one icon provider at mount time. A lone
    # icon reference (including the older XP bookmark example) is still exact.
    if {'icon', 'xpIcon'} <= used:
        used.remove('icon' if '.rui-theme-cobaltxp' in page.classes else 'xpIcon')
    for key in used:
        require(providers.get(key) in page.scripts, f'{name}: missing provider for {key}')
    # The paired form also activates a second, preloaded root via classList.replace.
    roots.update('.' + k for k in re.findall(r"const rootClass = '([\w-]+)'", source))
    require(roots <= rules.keys(), f'{name}: unknown theme')
    required = set()
    helpers = {providers[k] for k in used if not providers[k].startswith('examples/')}
    demos = {tuple(sorted(classes)) for group in rules.values()
             for classes, _, _, _, example in group if example == name}
    for root in roots:
        for classes, api, path, scripts, example in rules[root]:
            if name == example and (api in used if api else classes <= page.classes):
                demos.discard(tuple(sorted(classes)))
            if path.endswith('/theme.css') or api in used or classes.intersection(page.classes):
                if api:
                    require(api in used, f'{name}: missing call to {api}')
                required.add(path)
                helpers.update(scripts)
                for p in scripts:
                    require(p in page.scripts, f'{name}: missing {p}')
                require([p for p in page.scripts if p in scripts] == scripts, f'{name}: script order {scripts}')
    require(not demos, f'{name}: example must demonstrate {sorted(demos)}')
    loaded = {p for p in page.scripts if not p.startswith('examples/')}
    require(loaded == helpers, f'{name}: unexpected scripts {sorted(loaded ^ helpers)}')
    common = [p for p in page.styles if not p.startswith('examples/')]
    require(set(common) == required, f'{name}: theme CSS mismatch {sorted(set(common) ^ required)}')
    require(common and common[0].endswith('/theme.css'), f'{name}: load theme.css first')
    for p in common:
        if p.startswith('themes/'):
            base = local(p, 'theme.css')
            require(base in common and common.index(base) <= common.index(p), f'{name}: load {base} first')
            tools = local(p, 'tools.css')
            if p.endswith('/collections.css') and tools in common:
                require(common.index(tools) < common.index(p), f'{name}: load tools before collections')
    return paths


def check(files):
    require(INDEX in files, f'Missing {INDEX}')
    require('references/components.zh-CN.md' not in files, 'Keep a single bilingual component index')
    doc = files[INDEX]
    assets = {p[7:]: s for p, s in files.items() if p.startswith('assets/')}
    links = {local(INDEX, path) for path in re.findall(r'\]\(([^)]+)\)', doc)}
    require(links <= files.keys(), f'Broken links: {sorted(links - files.keys())}')
    for ref in CODE.findall(doc):
        if '/' in ref and ref.endswith(('.css', '.js')):
            require(ref in assets, f'{INDEX}: missing {ref}')
    providers = {}
    for path, source in assets.items():
        if path.endswith('.js'):
            for key in re.findall(EXPORT, source):
                require(key not in providers, f'{path}: duplicate export {key}')
                providers[key] = path
    rules = public_rows(doc, assets, providers)
    pages = {p for p in assets if p.endswith('.html')}
    referenced = set()
    for name in sorted(pages):
        require('assets/' + name in links, f'Unlinked example {name}')
        referenced.update(check_example(name, assets, providers, rules))
    missing = assets.keys() - pages - referenced
    require(not missing, f'Unused files in examples: {sorted(missing)}')
    return len(pages)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('skill', type=Path, nargs='?', default=SKILL)
    args = parser.parse_args()
    try:
        count = check(read_skill(args.skill))
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(f'Component index: {exc}')
    print(f'PASS component index and {count} offline examples')
