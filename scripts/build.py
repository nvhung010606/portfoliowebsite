"""Build step: turns assets/css + assets/js into what visitors download.

    python3 scripts/build.py

Edit the source files as usual (index.html, assets/css/*.css, assets/js/**),
then run this before committing. scripts/serve.py runs it for you on every
page load, so while developing you never have to think about it.

  - CSS is minified and inlined into index.html between the build:css markers,
    so the first paint needs a single download.
  - JS modules are joined into assets/site.js, linked with a content hash, so
    visitors always get the current version and never a stale cached one.
"""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ["base", "page", "scenes", "deck-viewer"]
PRELOAD_FONT = "assets/fonts/inter.woff2"


def minify_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{};,>])\s*", r"\1", css)
    return css.replace(": ", ":").replace(";}", "}").strip()


def build_css():
    css = "\n".join((ROOT / f"assets/css/{name}.css").read_text() for name in CSS)
    # url() paths were relative to assets/css/; inlined, they are relative to index.html
    return minify_css(css).replace('url("../', 'url("assets/')


def strip_js(js):
    """Drop whole-line comments, blank lines and indentation (safe without a parser)."""
    js = re.sub(r"^\s*//.*$", "", js, flags=re.M)
    return "\n".join(line.strip() for line in js.splitlines() if line.strip())


def build_js():
    """Wrap each module in its own function scope, dependencies first."""
    order, seen, out = [], set(), []
    import_re = re.compile(r'^import \{([^}]+)\} from "(\.{1,2}/[^"]+)";$', re.M)

    def visit(path):
        if path in seen:
            return
        seen.add(path)
        for _, spec in import_re.findall(path.read_text()):
            visit((path.parent / spec).resolve())
        order.append(path)

    visit((ROOT / "assets/js/main.js").resolve())
    ids = {path: i for i, path in enumerate(order)}
    for path in order:
        src = path.read_text()
        exports = re.findall(r"^export (?:async )?(?:function|const) (\w+)", src, re.M)
        src = import_re.sub(lambda m: f"const {{{m[1]}}} = M[{ids[(path.parent / m[2]).resolve()]}];", src)
        src = re.sub(r"^export ", "", src, flags=re.M)
        if re.search(r"^(import|export)\b", src, re.M):
            raise SystemExit(f"{path.name}: only `import {{ a }} from \"./x.js\";` and `export function/const` are supported")
        out.append(f"M[{ids[path]}] = (() => {{\n{strip_js(src)}\nreturn {{ {', '.join(exports)} }};\n}})();")
    return '(() => {\n"use strict";\nconst M = [];\n' + "\n".join(out) + "\n})();\n"


def write(path, text):
    if not path.exists() or path.read_text() != text:
        path.write_text(text)


def fill(html, name, content):
    pattern = re.compile(rf"(<!-- build:{name} -->).*?(<!-- /build:{name} -->)", re.S)
    html, count = pattern.subn(lambda m: m[1] + content + m[2], html)
    if count != 1:
        raise SystemExit(f"index.html needs exactly one build:{name} block")
    return html


def build():
    js = build_js()
    write(ROOT / "assets/site.js", js)
    digest = hashlib.sha256(js.encode()).hexdigest()[:10]
    page = ROOT / "index.html"
    html = page.read_text()
    html = fill(html, "css", f"<style>{build_css()}</style>")
    html = fill(html, "js",
                f'<link rel="preload" as="font" type="font/woff2" href="{PRELOAD_FONT}" crossorigin />'
                f'<script defer src="assets/site.js?v={digest}"></script>')
    write(page, html)
    return digest


if __name__ == "__main__":
    print("built, version", build())
