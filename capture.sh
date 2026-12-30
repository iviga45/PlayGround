#!/usr/bin/env bash
set -uo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

: "${RUNTIME_DIR:=/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
if /usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"; then
  exit 0
else
  status=$?
fi

# The runtime reporter preserves its own exit codes (75 temporary, 1 defect).
case "$status" in
  75|1) exit "$status" ;;
  *) exit 1 ;;
esac
