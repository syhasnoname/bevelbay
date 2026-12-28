"""Build the standalone BevelBay homepage with the Python standard library."""
import json
import re
from base64 import b64encode
from pathlib import Path

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
OUTPUT = ROOT / "dist/website/index.html"


def asset(folder, name):
    path = (folder / name).resolve()
    if not (path.is_relative_to(SITE) or path.is_relative_to(ROOT / "skills/bevelbay/assets")):
        raise ValueError(f"Unexpected website asset: {name}")
    return path.read_text(encoding="utf-8").strip()


def svg_url(folder, name):
    encoded = b64encode(asset(folder, name).encode()).decode("ascii")
    return "data:image/svg+xml;base64," + encoded


def inline_page(folder, *, entry_script=""):
    source = asset(folder, "index.html")
    notice = (ROOT / "LICENSE").read_text(encoding="utf-8").strip()
    # Keep the encoding declaration ahead of the license and any routing script.
    charset = '<meta charset="utf-8">'
    if source.count(charset) != 1:
        raise ValueError(f"Expected one UTF-8 declaration in {folder.name}")
    header = f"{charset}\n<!--\n{notice}\n-->"
    if entry_script:
        header += f"\n<script>\n{entry_script}</script>"
    source = source.replace(charset, header)
    source = re.sub(r'<link rel="icon" href="([^"]+)">',
                    lambda m: '<link rel="icon" href="' + svg_url(folder, m[1]) + '">', source)
    source = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
                    lambda m: "<style>\n" + asset(folder, m[1]) + "\n</style>", source)
    source = re.sub(r'<img src="([^"]+\.svg)" alt="">',
                    lambda m: asset(folder, m[1]).replace(
                        "<svg ", '<svg aria-hidden="true" class="bb-brand-icon" ', 1), source)

    def script(match):
        code = asset(folder, match[1])
        disk = re.fullmatch(r"demos/(\w+)/disk\.js", match[1])
        if disk:
            name = disk[1]
            marker = f"/* {name} document */null"
            if code.count(marker) != 1:
                raise ValueError(f"Expected one embedded document for {name}")
            label = f"demos/{name}/label.svg"
            if label in code:
                code = code.replace(label, svg_url(folder, label))
            # The embedded document must never close its enclosing script tag.
            document = inline_page(folder / "demos" / name)
            code = code.replace(marker, json.dumps(document, ensure_ascii=False).replace("<", r"\u003c"))
        return "<script>\n" + code + "\n</script>"

    return re.sub(r'<script src="([^"]+)"></script>', script, source)


if __name__ == "__main__":
    page = inline_page(SITE)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(page.encode("utf-8"))
    print(OUTPUT)
