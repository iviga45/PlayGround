#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${RUNTIME_DIR:=/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$CAPTURE_DIR"
run_timed test -f "$RUNTIME_DIR/scripts/default-capture.mjs"
cd "$PROJECT_DIR"

# The runtime helper opens only CAPTURE_URL, saves both viewport sizes, and closes
# its own browser. Strict mode makes page/rendering errors fail this capture.
if run_timed env \
  CAPTURE_URL="$CAPTURE_URL" \
  CAPTURE_DIR="$CAPTURE_DIR" \
  CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-main}" \
  CAPTURE_STRICT=1 \
  node "$RUNTIME_DIR/scripts/default-capture.mjs"; then
  exit 0
else
  status=$?
fi

# Preserve the capture helper's distinction between temporary infrastructure
# failures (75) and script/rendering defects (1).
case "$status" in
  75|1) exit "$status" ;;
  *) exit 1 ;;
esac
