#!/bin/bash
set -e
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null || ! python3 -V; then
  echo 'Please install Python 3 from https://www.python.org/downloads/macos/ and try again.'
  exit 1
fi
exec python3 - <<'PY'
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import webbrowser
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='public')) as server:
    url = f'http://127.0.0.1:{server.server_port}/'
    print(f'ENCORE    {url}    Ctrl+C to stop', flush=True)
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
