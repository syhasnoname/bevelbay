"""Build reproducible BevelBay archives without installing any packages."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from runpy import run_path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

project = Path(__file__).resolve().parents[1]
source = project / "skills" / "bevelbay"
version = json.loads((project / "package.json").read_text(encoding="utf8"))["version"]
stem = f"bevelbay-{version}"
candidate = project / "dist" / f"{stem}.zip"
source_archive = project / "dist" / f"{stem}-source.zip"
site_archive = project / "dist" / f"{stem}-site.zip"
release_dir = project / "dist" / "release" / f"v{version}"


def collect(base, patterns):
    files = {}
    for pattern in patterns:
        paths = sorted(base.glob(pattern))
        if not paths:
            raise FileNotFoundError(pattern)
        for file in paths:
            if file.is_symlink() or base not in file.resolve().parents:
                raise ValueError(f"Unexpected link: {file}")
            if not file.is_file() or file.name.startswith(".") and file.name != ".gitignore":
                continue
            data = file.read_bytes()
            if file.suffix != ".png" and any(s in data for s in (b"/home/", b"/tmp/", b"file:///", b"C:\\Users\\")):
                # This script itself lists the blocked prefixes.
                if file.resolve() != Path(__file__).resolve():
                    raise ValueError(f"Machine-specific path: {file}")
            files[file.relative_to(base).as_posix()] = data
    return files


def skill_files():
    files = collect(source, ["LICENSE", "SKILL.md", "agents/openai.yaml", "references/*.md",
                            "assets/brand/bevelbay.svg", "assets/**/*.css", "assets/**/*.js",
                            "assets/examples/*.html"])
    if files["LICENSE"] != (project / "LICENSE").read_bytes():
        raise ValueError("Skill and project licenses differ")
    for name in ["references/components.md",
                 "references/cobaltxp.md", "references/cobaltxp.zh-CN.md",
                 "references/inbox.md", "references/inbox.zh-CN.md",
                 "references/reading.md", "references/reading.zh-CN.md",
                 "references/commands.md", "references/commands.zh-CN.md",
                 "references/tree.md", "references/tree.zh-CN.md",
                 "references/files.md", "references/files.zh-CN.md",
                 "references/changes.md", "references/changes.zh-CN.md"]:
        if name not in files:
            raise FileNotFoundError(name)
    for name in ["themes/teal98/theme.css", "themes/teal98/forms.css", "themes/teal98/icons.js",
                 "themes/cobaltxp/theme.css", "themes/cobaltxp/forms.css", "themes/cobaltxp/tools.css",
                 "themes/cobaltxp/collections.css", "examples/print-queue.html",
                 "examples/print-queue.css", "examples/print-queue.js",
                 "examples/album-tool.html", "examples/album-tool.css",
                 "examples/album-pair.html", "examples/album-pair.css", "examples/album-pair.js",
                 "examples/album-settings.html", "examples/album-settings.js",
                 "examples/album-settings.css", "examples/album-meadow.js",
                 "themes/teal98/tools.css", "themes/teal98/collections.css",
                 "themes/teal98/menubar.css", "themes/teal98/toolbar.css",
                 "themes/cobaltxp/menubar.css", "themes/cobaltxp/tree.css", "themes/cobaltxp/icons.js",
                 "themes/cobaltxp/desktop.css", "examples/index-xp.html", "examples/home-xp.css",
                 "examples/navigation.html", "examples/navigation-xp.html",
                 "examples/navigation.css", "examples/navigation.js",
                 "components/menubar.js", "components/toolbar.js", "themes/cobaltxp/toolbar.css",
                 "examples/toolbar.html", "examples/toolbar-xp.html",
                 "examples/toolbar-demo.css", "examples/toolbar-demo.js",
                 "examples/bay-album.html", "examples/bay-album-xp.html",
                 "examples/bay-album.css", "examples/bay-album.js",
                 "themes/teal98/tree.css", "components/tree.js",
                 "examples/folders.html", "examples/folders.css", "examples/folders.js",
                 "examples/files.html", "examples/files-xp.html", "examples/files.css", "examples/files-data.js", "examples/files.js",
                 "examples/commands.html", "examples/commands.css", "examples/commands.js",
                 "components/list.js", "components/confirm.js",
                 "examples/inbox.html", "examples/inbox-xp.html", "examples/inbox.css", "examples/inbox-art.css",
                 "examples/inbox-data.js", "examples/inbox.js",
                 "examples/mail-search.html", "examples/mail-search.css", "examples/mail-search.js",
                 "examples/bookmarks-xp.html", "examples/bookmarks-xp.css",
                 "examples/bookmarks.html", "examples/bookmarks.css", "examples/bookmarks.js",
                 "examples/states.html", "examples/states.css", "examples/states.js",
                 "components/desktop.css", "components/desktop.js", "locales/language.js", "examples/index.html",
                 "examples/home.css", "examples/home.js", "examples/album.css", "examples/album.js", "examples/scenes.js",
                 "examples/preferences.html", "examples/preferences.css", "examples/preferences.js",
                 "examples/preferences-xp.html", "examples/preferences-xp.css"]:
        if "assets/" + name not in files:
            raise FileNotFoundError(name)
    return files


def public_files(skill):
    # Keep old captures and private coordination files out of the public source archive.
    workflows = [".github/test.yml.example"]
    if (project / ".github/workflows/test.yml").is_file():
        workflows.append(".github/workflows/test.yml")
    files = collect(project, [
        ".gitignore", "LICENSE", "README.md", "README.zh-CN.md", "CONTRIBUTING.md", "CONTRIBUTING.zh-CN.md", "CHANGELOG.md",
        "package.json", "package-lock.json", ".github/ISSUE_TEMPLATE/*.md",
        ".github/PULL_REQUEST_TEMPLATE.md", *workflows,
        "docs/teal98.md", "docs/teal98.zh-CN.md",
        "docs/install.md", "docs/install.zh-CN.md", "docs/releases/*.md",
        # Include both README posters and their linked videos, leaving review drafts out.
        "docs/previews/bevelbay-en.png", "docs/previews/bevelbay-en.mp4",
        "docs/previews/bevelbay-zh-CN.png", "docs/previews/bevelbay-zh-CN.mp4",
        "docs/previews/teal98-folder.png", "docs/previews/teal98-about.png",
        "docs/previews/components-en.png", "docs/previews/components-zh-CN.png",
        "docs/previews/preferences-en.png", "docs/previews/preferences.png",
        "website/README.md", "website/README.zh-CN.md", "website/build.py", "website/index.html",
        "website/assets/wordmark.svg", "website/styles/*.css", "website/scripts/*.js",
        "website/demos/frame.js", "website/demos/taskbar.js", "website/demos/taskbar.css",
        "website/demos/baycity/label.svg", "website/demos/desktop98/label.svg",
        *(f"website/demos/{disk}/{pattern}" for disk in ("yi98", "baycity", "desktop98")
          for pattern in ("*.js", "*.css", "index.html")),
        "website/tests/*.cjs", "scripts/site-entry.js",
        "tests/*.cjs", "scripts/pack.py", "scripts/check_candidate.py", "scripts/verify_release.py",
        "scripts/check_install.py", "scripts/test_install.py",
        "scripts/check_components.py", "scripts/test_components.py",
        "tests/fixtures/bookmark-host/index.html",
        "tests/fixtures/bookmark-host/host.css", "tests/fixtures/bookmark-host/host.js",
        "tests/fixtures/album-host/index.html", "tests/fixtures/album-host/host.css",
        "tests/fixtures/album-host/host.js", "tests/fixtures/album-host/personal.js",
        "tests/fixtures/album-host/demo.html", "tests/fixtures/album-host/demo.js",
        "tests/fixtures/album-host/demo.css",
        "evals/check-delivery.cjs", "evals/fixtures/delivery/index.html",
        "evals/selection/delivery.html.txt",
        "evals/benchmark/README.md", "evals/benchmark/README.zh-CN.md",
        "evals/benchmark/clients.md", "evals/benchmark/score.py",
        "evals/benchmark/test_score.py", "evals/benchmark/mail.md", "evals/benchmark/mail.zh-CN.md",
        "evals/benchmark/mail.json", "evals/benchmark/capture.py", "evals/benchmark/check-mail.cjs",
        "evals/benchmark/evaluate.py", "evals/benchmark/test_mail.py",
        "evals/benchmark/generation.json", "evals/benchmark/generation.py", "evals/benchmark/generation.md",
        "evals/benchmark/generation.zh-CN.md", "evals/benchmark/test_generation.py", "evals/benchmark/record_apps.py",
        "evals/benchmark/regression.py", "evals/benchmark/test_record_apps.py",
        "evals/benchmark/harbor.json", "evals/benchmark/harbor.md",
        "evals/benchmark/harbor.zh-CN.md", "evals/benchmark/harbor_rules.py",
        "evals/benchmark/record_harbor.py", "evals/benchmark/build_harbor.py",
        "evals/benchmark/evaluate_harbor.py", "evals/benchmark/check-harbor.cjs",
        "evals/benchmark/test_harbor_rules.py", "evals/benchmark/test_harbor.py",
        "evals/benchmark/holdout.py", "evals/benchmark/test_holdout.py",
        "evals/benchmark/holdout.md", "evals/benchmark/holdout.zh-CN.md",
        "evals/benchmark/layout.cjs", "evals/benchmark/test_layout.cjs",
        "evals/benchmark/layout.md", "evals/benchmark/layout.zh-CN.md",
        "evals/benchmark/paired.py", "evals/benchmark/test_paired.py",
        "evals/benchmark/paired.md", "evals/benchmark/paired.zh-CN.md",
        "evals/benchmark/harbor/index.html", "evals/benchmark/harbor/package.json",
        "evals/benchmark/harbor/package-lock.json", "evals/benchmark/harbor/vite.config.js",
        "evals/benchmark/harbor/src/Pickup.jsx", "evals/benchmark/harbor/src/Pickup.module.css",
        "evals/benchmark/harbor/src/host.css", "evals/benchmark/harbor/src/main.jsx",
    ])
    files.update({"skills/bevelbay/" + name: data for name, data in skill.items()})
    return files


def site_files(public):
    # Keep the existing example URLs available beside the new homepage.
    assets = "skills/bevelbay/assets/"
    files = {name: data for name, data in public.items() if name.startswith(assets) or name == "LICENSE"}
    builder = run_path(str(project / "website" / "build.py"))
    # Only the full static site contains the standalone examples.
    script = public["scripts/site-entry.js"].decode("utf-8")
    files["index.html"] = builder["inline_page"](builder["SITE"], entry_script=script).encode("utf-8")
    return files


def release_files():
    files = {path.name: path.read_bytes() for path in (candidate, source_archive)}
    checksums = "".join(f"{sha256(data).hexdigest()}  {name}\n" for name, data in files.items())
    files["SHA256SUMS"] = checksums.encode("ascii")
    return files


def check_archive(target, contents):
    with ZipFile(target) as archive:
        if sorted(archive.namelist()) != sorted(contents):
            raise ValueError(f"File list differs from source in {target.name}")
        for name, data in contents.items():
            if archive.read(name) != data:
                raise ValueError(f"Rebuild {target.name} after editing {name}")
    print(f"Verified {len(contents)} files in {target.name} ({target.stat().st_size} bytes)")


def in_folder(folder, files):
    return {f"{folder}/{name}": data for name, data in files.items()}


def write(target, contents):
    target.parent.mkdir(exist_ok=True)
    with ZipFile(target, "w") as archive:
        for name, data in sorted(contents.items()):
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    check_archive(target, contents)


def stage_release():
    release_dir.mkdir(parents=True, exist_ok=True)
    files = release_files()
    for path in release_dir.iterdir():
        if path.name not in files or path.is_symlink() or not path.is_file():
            raise ValueError(f"Unexpected release attachment: {path}")
    for name, data in files.items():
        (release_dir / name).write_bytes(data)
    print(f"Staged {len(files)} release attachments in {release_dir.relative_to(project)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate", action="store_true", help="Build the versioned Skill archive")
    parser.add_argument("--source", action="store_true", help="Also build source and site ZIPs and stage release attachments")
    args = parser.parse_args()
    skill = skill_files()
    target = candidate if args.candidate or args.source else project / "dist/bevelbay-preview.zip"
    write(target, in_folder("bevelbay", skill))
    if args.source:
        public = public_files(skill)
        write(source_archive, in_folder(stem, public))
        write(site_archive, site_files(public))
        stage_release()
