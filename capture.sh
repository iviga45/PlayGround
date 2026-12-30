#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"

case "$(realpath -m -- "$CAPTURE_DIR")/" in
  "$(realpath -m -- "$PROJECT_DIR")/"*)
    echo "CAPTURE_DIR must be outside the project directory." >&2
    exit 1
    ;;
esac

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed mkdir -p -- "$CAPTURE_DIR"
# Runtime Playwright capture validates navigation/rendering and always closes its browser.
export CAPTURE_STRICT=1
run_timed node "$RUNTIME_DIR/scripts/default-capture.mjs"
