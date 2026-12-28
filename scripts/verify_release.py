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
from time import monotonic
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ENGINES = ("chromium", "firefox", "webkit")
# Pin the approved MIT terms independently of both distributed license files.
MIT_TERMS = "fe2a9817987f862eaced948f0468c7f51d2fedfc48c5c505b246a49a3870e9a5"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_docs(public, version):
    """Check paired guides and the inline links used by the distributed Markdown."""
    license_text = public["LICENSE"].decode().replace("\r\n", "\n")
    header = re.match(r"MIT License\s+Copyright \(c\) \d{4} BevelBay contributors\s+", license_text)
    require(header, "Check the MIT license and attribution")
    terms = " ".join(license_text[header.end():].split()).encode()
    require(sha256(terms).hexdigest() == MIT_TERMS, "Incomplete or altered MIT license terms")
    require(json.loads(public["package.json"])["license"] == "MIT", "Unexpected package license")
    notes = public[f"docs/releases/{version}.md"].decode()
    require(notes.splitlines()[:1] == [f"# BevelBay {version}"], "Wrong release heading")
    for name in (f"docs/releases/{version}.md", "CHANGELOG.md"):
        text = public[name].decode()
        for heading in ("English", "简体中文"):
            start = f"\n## {heading}\n"
            section = text.partition(start)[2].split("\n## ", 1)[0].strip()
            require(section, f"Missing {heading} section in {name}")
            if name == "CHANGELOG.md":
                require(section.splitlines()[0].split(" · ")[0] == "### " + version,
                        f"Changelog is out of date in {heading}")
    refs = 0
    for name, data in public.items():
        if not name.endswith(".md"):
            continue
        text = data.decode()
        require(text.strip(), f"Empty document: {name}")
        if name == "skills/bevelbay/references/components.md":
            require("Choose components" in text and "选择组件" in text, "Missing bilingual component index")
            require("skills/bevelbay/references/components.zh-CN.md" not in public,
                    "Keep both languages in one component index")
        elif name.startswith("skills/bevelbay/references/") or name in (
                "README.md", "CONTRIBUTING.md", "docs/teal98.md", "website/README.md"):
            stem = name[:-3].removesuffix(".zh-CN")
            require(stem + ".md" in public and stem + ".zh-CN.md" in public, f"Unpaired guide: {name}")
            require(any(line.strip() and not line.startswith("#") for line in text.splitlines()),
                    f"Empty guide: {name}")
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
    import check_candidate
    import pack

    with TemporaryDirectory(prefix="bevelbay-layout-") as folder:
        check_candidate.verify(Path(folder), True)
        check_candidate.verify_release(Path(folder), True)
    public = pack.public_files(pack.skill_files())
    if (ROOT / ".git").exists():
        paths = subprocess.check_output(
            ["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=ROOT
        ).decode().strip("\0").split("\0")
        require(set(paths) == set(public), f"Review the source manifest: {sorted(set(paths) ^ set(public))}")
    return {"public_files": len(public), "local_links": check_docs(public, pack.version)}


def hashes(root):
    import pack

    files = [pack.candidate, pack.source_archive, pack.site_archive, *sorted(pack.release_dir.iterdir())]
    return {str(f.relative_to(ROOT)): sha256((root / f.relative_to(ROOT)).read_bytes()).hexdigest()
            for f in files}


def rebuild(temp, approved, engine=None, offline=False):
    import pack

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
        # Always exercise this copy of the offline build, never a developer's preview.
        env.pop("WEBSITE_URL", None)
        env.pop("WEBSITE_SHOTS", None)
        run(sys.executable, "website/build.py")
        for suite in ("integration", "components", "dos", "get-started", "yi98", "baycity", "desktop98"):
            run("node", f"website/tests/{suite}.cjs")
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
    started = monotonic()
    results = {"version": None, "scope": scope, "passed": False, "checks": {},
               "started": datetime.now(timezone.utc).isoformat()}
    stage = "package version"
    try:
        version = json.loads((ROOT / "package.json").read_text(encoding="utf8")).get("version")
        require(isinstance(version, str) and re.fullmatch(r"\d+\.\d+\.\d+(?:-[\w.-]+)?", version),
                "Missing or invalid version in package.json")
        results["version"] = version
        stage = "build"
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
        report = ROOT / "dist" / "checks" / f"bevelbay-{results['version'] or 'unknown'}-{scope}.json"
        report.parent.mkdir(parents=True, exist_ok=True)
        results["elapsed_seconds"] = round(monotonic() - started, 3)
        results["finished"] = datetime.now(timezone.utc).isoformat()
        report.write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"{'PASS' if results['passed'] else 'FAIL'} {scope}: {report}")
    return 0 if results["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
