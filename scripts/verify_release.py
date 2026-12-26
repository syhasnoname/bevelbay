"""Validate a prepared release, rebuild from source and run the browser suites."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import posixpath
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

import check_candidate
import pack

ROOT = pack.project
ENGINES = ("chromium", "firefox", "webkit")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_docs(public):
    """Check paired guides and the inline links used by the distributed Markdown."""
    license_text = public["LICENSE"].decode()
    require(license_text.startswith("MIT License\n") and "BevelBay contributors" in license_text
            and "Permission is hereby granted" in license_text, "Check the MIT license and attribution")
    require(json.loads(public["package.json"])["license"] == "MIT", "Unexpected package license")
    notes = public[f"docs/releases/{pack.version}.md"].decode()
    require(notes.splitlines()[0] == f"# BevelBay {pack.version}", "Wrong release heading")
    for name in (f"docs/releases/{pack.version}.md", "CHANGELOG.md"):
        text = public[name].decode()
        for heading in ("English", "简体中文"):
            start = f"\n## {heading}\n"
            section = text.partition(start)[2].split("\n## ", 1)[0].strip()
            require(section, f"Missing {heading} section in {name}")
            if name == "CHANGELOG.md":
                require(section.splitlines()[0].split(" · ")[0] == "### " + pack.version,
                        f"Changelog is out of date in {heading}")
    refs = 0
    for name, data in public.items():
        if not name.endswith(".md"):
            continue
        if name.startswith("skills/bevelbay/references/") or name in ("README.md", "CONTRIBUTING.md", "docs/teal98.md"):
            stem = name[:-3].removesuffix(".zh-CN")
            require(stem + ".md" in public and stem + ".zh-CN.md" in public, f"Unpaired guide: {name}")
        text = data.decode()
        for raw in re.findall(r'\]\(([^)]+)\)|<img [^>]*?src="([^"]+)"', text):
            href = urlsplit(raw[0] or raw[1])
            if href.scheme or href.netloc:
                continue
            target = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(href.path))) if href.path else name
            exists = target in public or any(path.startswith(target + "/") for path in public)
            require(exists, f"Missing local link in {name}: {target}")
            if href.fragment and target.endswith(".md"):
                dest = public[target].decode()
                headings = re.findall(r"^#+ (.+)$", dest, re.M)
                ids = {re.sub(r"[^\w -]", "", h.lower()).replace(" ", "-") for h in headings}
                ids.update(re.findall(r'id="([^"]+)"', dest))
                require(unquote(href.fragment) in ids, f"Missing anchor in {name}: {target}#{href.fragment}")
            refs += 1
    return refs


def validate():
    with TemporaryDirectory(prefix="bevelbay-layout-") as folder:
        check_candidate.verify(Path(folder), True)
        check_candidate.verify_release(Path(folder), True)
    public = pack.public_files(pack.skill_files())
    if (ROOT / ".git").exists():
        paths = subprocess.check_output(
            ["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=ROOT
        ).decode().strip("\0").split("\0")
        require(set(paths) == set(public), f"Review the source manifest: {sorted(set(paths) ^ set(public))}")
    return {"public_files": len(public), "local_links": check_docs(public)}


def hashes(root):
    files = [pack.candidate, pack.source_archive, pack.site_archive, *sorted(pack.release_dir.iterdir())]
    return {str(f.relative_to(ROOT)): sha256((root / f.relative_to(ROOT)).read_bytes()).hexdigest()
            for f in files}


def rebuild(temp, approved, engine=None, offline=False):
    with ZipFile(pack.source_archive) as archive:
        archive.extractall(temp)
    cwd = temp / pack.stem
    env = os.environ.copy()
    env.pop("NODE_PATH", None)

    def run(*cmd):
        subprocess.run(cmd, env=env, cwd=cwd, check=True)

    if engine:
        env["ENGINE"] = engine
        run("npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", *(["--offline"] if offline else []))
        run("npm", "test")
    run(sys.executable, "scripts/pack.py", "--source")
    args = [] if engine else ["--files-only"]
    run(sys.executable, "scripts/check_candidate.py", "--release", *args)
    require(hashes(cwd) == approved, "Rebuilt ZIPs or release attachments differ")
    return {"reproduced": True, "browser": engine}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build", action="store_true", help="Explicitly build the archives before checking them")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--files-only", action="store_true", help="Check and rebuild without npm or browsers")
    group.add_argument("--engine", choices=ENGINES, help="Run just this engine, e.g. in a CI matrix")
    parser.add_argument("--offline", action="store_true", help="Use npm's local cache for clean installs")
    args = parser.parse_args()
    scope = "files" if args.files_only else args.engine or "all"
    report = ROOT / "dist" / "checks" / f"{pack.stem}-{scope}.json"
    report.parent.mkdir(parents=True, exist_ok=True)
    results = {"version": pack.version, "scope": scope, "passed": False, "checks": {},
               "started": datetime.now(timezone.utc).isoformat()}
    stage = "build"
    try:
        if args.build:
            subprocess.run([sys.executable, ROOT / "scripts/pack.py", "--source"], cwd=ROOT, check=True)
        stage = "archives and documentation"
        results["checks"][stage] = validate()
        approved = results["sha256"] = hashes(ROOT)
        engines = [None] if args.files_only else [args.engine] if args.engine else ENGINES
        for engine in engines:
            stage = engine or "rebuild"
            print(f"Checking {stage} in a clean source directory", flush=True)
            with TemporaryDirectory(prefix="bevelbay-check-") as temp:
                results["checks"][stage] = rebuild(Path(temp), approved, engine, args.offline)
        stage = "final comparison"
        require(hashes(ROOT) == approved, "Release files changed during checks")
        results["passed"] = True
    except Exception as exc:
        results["failure"] = {"stage": stage, "error": str(exc)}
        print(f"FAIL {stage}: {exc}", file=sys.stderr)
    finally:
        results["finished"] = datetime.now(timezone.utc).isoformat()
        report.write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"{'PASS' if results['passed'] else 'FAIL'} {scope}: {report}")
    return 0 if results["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
