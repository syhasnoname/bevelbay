"""Check a project Skill, preflight a new installation, or explicitly install offline."""
import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path, PureWindowsPath
import re
import stat
import sys


SHARED = Path('.agents/skills')


class Blocked(Exception):
    """An occupied or unsafe location requires a user's review."""


def skill_names(path):
    """Read simple front matter names only. Never use the body to identify a Skill."""
    with path.open('rb') as stream:
        header = stream.read(8192).decode('utf-8-sig', errors='replace').splitlines()
    if not header or header[0].strip() != '---':
        return
    for line in header[1:]:
        if line.strip() == '---':
            break
        match = re.fullmatch(r"""\s*name:\s*(['"]?)([^\s'"#]+)\1\s*(?:#.*)?""", line, re.I)
        if match:
            yield match[2]


def relative_dir(value, lang):
    path = Path(value)
    if (not path.parts or path.anchor or PureWindowsPath(value).anchor or
            (os.name != 'nt' and '\\' in str(value)) or path.parts[0].startswith('~') or
            any(p.casefold() in ('..', '.git', '.hg', '.svn', 'bevelbay', 'skill.md', 'skills-lock.json') or
                p.endswith((' ', '.')) or ':' in p or any(ord(c) < 32 for c in p)
                for p in path.parts)):
        raise ValueError('请指定项目内的相对父目录，不含 bevelbay 或 ..' if lang == 'zh-CN' else
                         'Use a project-relative parent directory without bevelbay or ..')
    return path


def mode(path):
    """Treat Windows junctions and other reparse points like symlinks, including broken ones."""
    try:
        info = path.lstat()
    except FileNotFoundError:
        return 0
    if getattr(info, 'st_file_attributes', 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        return stat.S_IFLNK
    return info.st_mode


def check_lock(path, msg):
    """Check only the project lock's structure and names. Never update or resolve its sources."""
    kind = mode(path)
    if not kind:
        return
    if not stat.S_ISREG(kind):
        raise Blocked(msg('Expected a regular file, not a link: ', '需要普通文件，不能使用链接：') + path.name)

    def invalid_constant(value):
        # Python also accepts NaN and Infinity unless explicitly disallowed.
        raise ValueError(value)

    def unique(pairs):
        fields = dict(pairs)
        if len(fields) != len(pairs):
            raise ValueError
        return fields

    try:
        lock = json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique,
                          parse_constant=invalid_constant)
        if (not isinstance(lock, dict) or type(lock.get('version')) is not int or lock['version'] < 1
                or not isinstance(lock.get('skills'), dict)):
            raise ValueError
        for name, entry in lock['skills'].items():
            if name.strip().casefold() == 'bevelbay':
                raise Blocked(msg('BevelBay already listed in ', '已有 BevelBay 记录：') + path.name)
            if (not name.strip() or not isinstance(entry, dict)
                    or not isinstance(entry.get('source'), str) or not entry['source'].strip()):
                raise ValueError
    except (ValueError, RecursionError):
        raise Blocked(msg('Invalid lock file: ', '锁文件格式无效：') + path.name) from None


def inspect(project, expected, lang='en', skills_dir=SHARED, *, preflight=False):
    """Keep the original read-only comparison API. Preflight requires a vacant destination."""
    def msg(en, zh):
        return zh if lang == 'zh-CN' else en

    project = project.absolute()
    parent = project / relative_dir(skills_dir, lang)
    home = parent / 'bevelbay'
    shared = project / SHARED
    siblings = set()

    def label(path):
        return path.relative_to(project).as_posix() if path.is_relative_to(project) else str(path)

    def checked(path):
        kind = mode(path)
        if stat.S_ISLNK(kind):
            raise Blocked(msg('Link found. Check the actual directory separately (e.g. .agents/skills): ',
                              '发现链接。请单独核对实际目录（如 .agents/skills）：') + label(path))
        return kind

    def directory(path):
        kind = checked(path)
        if kind and not stat.S_ISDIR(kind):
            raise Blocked(msg('Expected a regular directory at ', '这里需要一个普通目录 ') + label(path))
        return bool(kind)

    def check_partial(folder):
        # A flattened or renamed copy may have lost its entry file.
        assets = folder / 'assets'
        brand = assets / 'brand'
        if (stat.S_ISDIR(checked(assets)) and stat.S_ISDIR(checked(brand))
                and checked(brand / 'bevelbay.svg')):
            raise Blocked(msg('Possible partial BevelBay copy in ', '可能残留 BevelBay 文件：') + label(folder))

    def scan(folder):
        current = project
        for part in folder.relative_to(project).parts:
            current /= part
            if not directory(current):
                return
            if checked(current / 'SKILL.md'):
                raise Blocked(msg('Unexpected entry at ', '入口层级不符 ') + label(current / 'SKILL.md'))

        if preflight:
            check_partial(folder)
        for child in sorted(folder.iterdir()):
            if child == home and not preflight:
                continue
            if child.name.casefold() == 'bevelbay':
                checked(child)
                if folder != parent:
                    raise Blocked(msg('Check the existing shared copy at ', '请核对已有的共享副本：') + label(child))
                raise Blocked(msg('Already occupied: ', '已有文件或目录：') + label(child))
            # Compare the literal CLI link with an already checked sibling. Never traverse it.
            if (folder != shared and child.name in siblings and child.is_symlink()
                    and os.readlink(child) == os.path.relpath(shared / child.name, folder)):
                continue
            if not stat.S_ISDIR(checked(child)):
                continue
            entry = child / 'SKILL.md'
            names = list(skill_names(entry)) if stat.S_ISREG(checked(entry)) else []
            if any(n.casefold() == 'bevelbay' for n in names):
                raise Blocked(msg('Another BevelBay copy in ', '另有一份 BevelBay 位于 ') + label(child))
            if folder == shared and names == [child.name]:
                siblings.add(child.name)
            if preflight and not names:
                check_partial(child)

    try:
        # Check each ancestor before looking below it. Do not resolve an alias into its target.
        for part in [*reversed(project.parents), project]:
            if not directory(part):
                return [msg('Project directory not found', '找不到项目目录')]
        scan(shared)
        if parent != shared:
            scan(parent)
        if preflight:
            check_lock(project / 'skills-lock.json', msg)
            return []
        entry = home / 'SKILL.md'
        if directory(home):
            nested = home / 'bevelbay'
            if directory(nested) and checked(nested / 'SKILL.md'):
                return [msg('Unexpected entry at ', '入口层级不符 ') + label(nested / 'SKILL.md')]
        if not stat.S_ISREG(checked(entry)):
            return [msg('Expected a regular file at ', '应当能在这里找到普通文件 ') + label(entry)]
    except Blocked as error:
        return [str(error)]

    issues = []
    for name, contents in sorted(expected.items()):
        item = home / name
        if (any(not stat.S_ISDIR(mode(home / part)) for part in reversed(Path(name).parents))
                or not stat.S_ISREG(mode(item))):
            issues.append(msg('Missing or not a regular file ', '缺少文件或文件类型不符 ') + name)
        elif item.read_bytes() != contents:
            issues.append(msg('Differs from this source copy ', '与当前源码不同 ') + name)
    return issues


def install(project, skills_dir, expected, lang):
    """Reserve a new tree exclusively. Publish SKILL.md last and undo only our creations."""
    issues = inspect(project, expected, lang, skills_dir, preflight=True)
    if issues:
        return issues
    parent = project / relative_dir(skills_dir, lang)
    home = parent / 'bevelbay'
    with ExitStack() as rollback:
        current = project
        for part in parent.relative_to(project).parts:
            current /= part
            kind = mode(current)
            if not kind:
                current.mkdir()
                rollback.callback(current.rmdir)
            elif not stat.S_ISDIR(kind):
                raise NotADirectoryError(str(current))
        home.mkdir()
        rollback.callback(home.rmdir)
        created = {home}
        for name in sorted(expected, key=lambda n: n == 'SKILL.md'):
            item = home / name
            for part in reversed(Path(name).parents):
                folder = home / part
                if folder not in created:
                    folder.mkdir()
                    rollback.callback(folder.rmdir)
                    created.add(folder)
            with item.open('xb') as stream:
                rollback.callback(item.unlink)
                stream.write(expected[name])
        issues = inspect(project, expected, lang, skills_dir)
        if not issues:
            rollback.pop_all()
        return issues


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('project', type=Path, help='Existing project root / 现有项目根目录')
    parser.add_argument('--skills-dir', default=SHARED.as_posix(),
                        help='Project-relative parent, default .agents/skills / 项目内相对父目录，默认 .agents/skills')
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--preflight', action='store_true', help='Check for conflicts only / 只读安装预检')
    action.add_argument('--install', action='store_true', help='Install a new copy offline / 离线首次安装')
    parser.add_argument('--lang', choices=('en', 'zh-CN'), default='en')
    args = parser.parse_args()
    zh = args.lang == 'zh-CN'
    try:
        import pack
        target = relative_dir(args.skills_dir, args.lang)
        expected = pack.skill_files()
        if args.install:
            issues = install(args.project.absolute(), target, expected, args.lang)
        else:
            issues = inspect(args.project, expected, args.lang, target, preflight=args.preflight)
    except (OSError, ValueError, KeyError, ImportError) as error:
        print('无法完成操作' if zh else 'Could not complete the operation', error, file=sys.stderr)
        return 2
    if args.preflight:
        scope = ', '.join(p.as_posix() for p in dict.fromkeys([target, SHARED]))
        print(f'只读预检仅覆盖 {scope} 和项目根的 skills-lock.json，不保证第三方安装工具的行为。' if zh else
              f'Read-only preflight covers only {scope} and the project skills-lock.json. '
              'Third-party installer behavior is not guaranteed.')
    if issues:
        print(*issues, sep='\n')
        print('请核对安装位置，先备份手改再合并。未更改文件。' if zh else
              'Check the installation path and back up edits before merging. No files changed.')
        return 1
    if args.preflight or args.install:
        status = ('已离线安装' if zh else 'Installed offline') if args.install else ('未发现冲突' if zh else 'No conflict found')
        print(f'{status} · BevelBay {pack.version} · {(target / "bevelbay").as_posix()}')
    if not args.preflight:
        entry = (target / 'bevelbay' / 'SKILL.md').as_posix()
        if zh:
            print(f'已核对 {len(expected)} 个文件，均与当前源码相同。文件一致不能证明客户端已发现或调用技能。')
            print('在本项目中新开会话，查看技能列表。Codex 可尝试 $bevelbay。')
            print('在 Claude Code 或 Cursor 的 / 菜单中查找 bevelbay，列出后再选择。')
            print('若列表只显示名称或找不到 bevelbay，请让助手先只读以下入口文件，核实适用范围，不改动项目。')
            print('无需重复安装。以下路径相对项目根目录。')
        else:
            print(f'{len(expected)} files match this source copy. This does not verify Skill discovery or invocation.')
            print('Open a new chat in this project and check the skills list. In Codex, try $bevelbay.')
            print('In Claude Code or Cursor, look for bevelbay in the / menu and select it if listed.')
            print('If the list shows only the name or you cannot find bevelbay, ask the assistant to read only '
                  'the file below to check whether the Skill fits your task. Leave the project unchanged.')
            print('No need to reinstall. The path is relative to the project root.')
        print(entry)
    return 0


if __name__ == '__main__':
    sys.dont_write_bytecode = True
    sys.exit(main())
