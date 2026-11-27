#!/usr/bin/env bash
# Build the Chrome Web Store upload zip with runtime files only (v1.2: paste-only checker, no exporter/content script).
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
OUT="dist/rednote-guard-v${VERSION}.zip"
mkdir -p dist
rm -f "$OUT"
zip -q -r -X "$OUT" \
  manifest.json popup.html popup.css popup.js \
  src/rules/xhs_compliance.js \
  icons assets/wechat-coffee-light.png \
  -x '*.DS_Store'
echo "$OUT"
