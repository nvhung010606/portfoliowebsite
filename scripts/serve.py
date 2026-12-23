"""Local dev server for the portfolio.

    python3 scripts/serve.py          # http://localhost:5173
    python3 scripts/serve.py 8000     # custom port

Rebuilds the page on every load and turns off browser caching, so a refresh
always shows your latest edits. Only this computer can reach it.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import build

ROOT = Path(__file__).resolve().parent.parent


class DevHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0].split("#")[0] in ("/", "/index.html"):
            build.build()
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    build.build()
    with ThreadingHTTPServer(("127.0.0.1", port), partial(DevHandler, directory=str(ROOT))) as httpd:
        print(f"Serving {ROOT} at http://localhost:{port}")
        httpd.serve_forever()
