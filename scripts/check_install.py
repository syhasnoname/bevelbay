"""Compare one project-local BevelBay copy with this source package, without changing either."""
import argparse
from pathlib import Path
import re
import sys

import pack


def identifies_bevelbay(path):
    """Recognize the simple name field used by the distributed Skill, including renamed copies."""
    if path.is_symlink() or not path.is_file():
        return False
    with path.open('rb') as stream:
        header = stream.read(8192).decode('utf-8-sig', errors='replace').splitlines()
    if not header or header[0].strip() != '---':
        return False
    for line in header[1:]:
        if line.strip() == '---':
            return False
        if re.fullmatch(r"""name:\s*(bevelbay|'bevelbay'|"bevelbay")\s*(?:#.*)?""", line):
            return True
    return False


def inspect(project, expected, lang='en'):
    def msg(en, zh):
        return zh if lang == 'zh-CN' else en

    if not project.is_dir():
        return [msg('Project directory not found', '找不到项目目录')]
    parent = project / '.agents' / 'skills'
    home = parent / 'bevelbay'
    entry = home / 'SKILL.md'
    location = entry.relative_to(project).as_posix()
    for part in (parent.parent, parent, home):
        if part.is_symlink() or (part.exists() and not part.is_dir()):
            return [msg('Expected a regular directory at ', '这里需要一个普通目录 ') + part.relative_to(project).as_posix()]

    issues = []
    if parent.is_dir():
        for folder in sorted(parent.iterdir()):
            if folder != home and not folder.is_symlink() and folder.is_dir() and identifies_bevelbay(folder / 'SKILL.md'):
                issues.append(msg('Another BevelBay copy in ', '另有一份 BevelBay 位于 ') + folder.relative_to(project).as_posix())
        for misplaced in (parent / 'SKILL.md', home / 'bevelbay' / 'SKILL.md'):
            if not misplaced.parent.is_symlink() and identifies_bevelbay(misplaced):
                issues.append(msg('Unexpected entry at ', '入口层级不符 ') + misplaced.relative_to(project).as_posix())
    if not entry.is_file() or entry.is_symlink():
        return issues + [msg('Expected a regular file at ', '应当能在这里找到普通文件 ') + location]

    for name, contents in sorted(expected.items()):
        item = home / name
        # Check every parent inside this copy before following a nested path.
        linked = any((home / part).is_symlink() for part in reversed(Path(name).parents))
        if linked or item.is_symlink() or not item.is_file():
            issues.append(msg('Missing or not a regular file ', '缺少文件或文件类型不符 ') + name)
        elif item.read_bytes() != contents:
            issues.append(msg('Differs from this source copy ', '与当前源码不同 ') + name)
    return issues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path, help='Project root containing .agents/skills/')
    parser.add_argument('--lang', choices=('en', 'zh-CN'), default='en')
    args = parser.parse_args()
    zh = args.lang == 'zh-CN'
    try:
        expected = pack.skill_files()
        issues = inspect(args.project, expected, args.lang)
    except (OSError, ValueError) as error:
        print('无法完成检查' if zh else 'Could not finish the check', error, file=sys.stderr)
        return 2
    if issues:
        print(*issues, sep='\n')
        print('请核对安装位置，先备份手改再合并。未更改文件。' if zh else
              'Check the installation path and back up edits before merging. No files changed.')
        return 1
    if zh:
        print(f'已核对 {len(expected)} 个文件，均与当前源码相同。请在项目会话中另行验证助手能否调用 $bevelbay。')
    else:
        print(f'{len(expected)} files match this source copy. Try $bevelbay in a project chat to check whether your assistant can use it.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
