#!/bin/sh
# Mac e Linux: prepara na primeira vez e abre o painel
set -e
cd "$(dirname "$0")"
if [ ! -f .venv/pronto ]; then
  python3 -m venv .venv
  .venv/bin/python -m pip install -r requirements.txt
  .venv/bin/python -m playwright install chromium
  touch .venv/pronto
fi
exec .venv/bin/python -m gerador.app
