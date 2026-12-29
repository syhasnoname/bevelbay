"""Verify that the local release candidate matches the project, then test isolated copies."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import pack
import check_install
from pack import candidate, project, source


def verify(folder, files_only):
    expected = {path.relative_to(source.parent).as_posix(): path for path in source.rglob("*")
                if path.is_file() and not path.name.startswith(".")}
    target = folder / "离线项目" / ".agents" / "skills"
    pack.check_archive(candidate, {name: file.read_bytes() for name, file in expected.items()})
    with ZipFile(candidate) as archive:
        archive.extractall(target)
    issues = check_install.inspect(folder / "离线项目", pack.skill_files())
    if issues:
        raise ValueError("\n".join(issues))
    root = target / "bevelbay"
    print(f"PASS {len(expected)} files, project-scoped layout", flush=True)
    subprocess.run([sys.executable, "-B", "scripts/check_components.py", root], cwd=project, check=True)
    if files_only:
        return
    subprocess.run([sys.executable, "-B", "scripts/test_install.py"], cwd=project, check=True)
    subprocess.run([sys.executable, "-B", "scripts/test_components.py"], cwd=project, check=True)
    for test in ["test_score.py", "test_mail.py", "test_generation.py", "test_record_apps.py",
                 "test_harbor_rules.py", "test_harbor.py", "test_holdout.py", "test_paired.py"]:
        subprocess.run([sys.executable, "-B", project / "evals/benchmark" / test], check=True)
    for script in ["evals/benchmark/test_layout.cjs", "tests/layout-modes.cjs", "tests/brand.cjs", "tests/portable.cjs", "tests/starter-desktop.cjs",
                   "tests/xp-desktop.cjs", "tests/locales.cjs", "tests/forms.cjs", "tests/layout-guard.cjs", "tests/preferences.cjs",
                   "tests/cobaltxp.cjs", "tests/xp-foundations.cjs", "tests/album-pair.cjs",
                   "tests/states.cjs", "tests/scope.cjs", "tests/collections.cjs", "tests/teal-focus.cjs",
                   "tests/confirm-focus.cjs", "tests/cobalt-collections.cjs",
                   "tests/tools.cjs", "tests/bookmarks.cjs", "tests/dual-bookmarks.cjs",
                   "tests/bookmark-host.cjs", "tests/commands.cjs", "tests/ime.cjs", "tests/toolbar.cjs", "tests/bay-album.cjs",
                   "tests/album-host.cjs",
                   "tests/photo-desk.cjs", "tests/tree.cjs", "tests/folders.cjs", "tests/xp-navigation.cjs",
                   "tests/files.cjs", "tests/file-manager.cjs", "tests/mail-search.cjs", "tests/inbox.cjs", "tests/inbox-desktop.cjs",
                   "tests/xp-apps.cjs",
                   "evals/check-delivery.cjs"]:
        subprocess.run(["node", project / script, root], check=True)


def verify_release(folder, files_only):
    public = pack.public_files(pack.skill_files())
    pack.check_archive(pack.source_archive, pack.in_folder(pack.stem, public))
    pack.check_archive(pack.site_archive, pack.site_files(public))

    lock = json.loads(public["package-lock.json"])
    if lock["version"] != pack.version or lock["packages"][""]["version"] != pack.version:
        raise ValueError("Update the lockfile to match package.json")
    notes = public[f"docs/releases/{pack.version}.md"].decode("utf8")
    attachments = pack.release_files()
    if {path.name for path in pack.release_dir.iterdir()} != set(attachments):
        raise ValueError("Release directory must contain exactly the two ZIPs and SHA256SUMS")
    for name, data in attachments.items():
        path = pack.release_dir / name
        if path.is_symlink() or path.read_bytes() != data:
            raise ValueError(f"Rebuild release attachment {name}")
        if name not in notes:
            raise ValueError(f"Missing {name} in release notes")
    print("PASS release attachments, checksums and version", flush=True)
    if not files_only:
        target = folder / "site"
        with ZipFile(pack.site_archive) as archive:
            archive.extractall(target)
        subprocess.run(["node", project / "tests/site.cjs", target], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--files-only", action="store_true", help="Skip Playwright tests")
    parser.add_argument("--release", action="store_true", help="Check release files and run site tests instead of component tests")
    args = parser.parse_args()
    with TemporaryDirectory(prefix="bevelbay-rc-") as directory:
        verify(Path(directory), args.files_only or args.release)
        if args.release:
            verify_release(Path(directory), args.files_only)
