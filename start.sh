#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$PROJECT_DIR/app"
PORT="${PORT:-${APP_PORT:-3000}}"
export PORT PROJECT_DIR

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed test -f "$APP_DIR/package.json"
/usr/bin/time -p bash -c 'cd "$1"' _ "$APP_DIR"
run_timed npm install --prefix "$APP_DIR" --no-audit --no-fund
cd "$APP_DIR"

needs_build=false
if [[ ! -f "$APP_DIR/dist/index.html" ]]; then
  needs_build=true
else
  changed_files="$(run_timed find "$APP_DIR/src" "$APP_DIR/index.html" "$APP_DIR/package.json" "$APP_DIR/package-lock.json" -type f -newer "$APP_DIR/dist/index.html" -print -quit)"
  if [[ -n "$changed_files" ]]; then
    needs_build=true
  fi
fi
if [[ "$needs_build" == true ]]; then
  run_timed npm run build
fi

BUILT_DIR="$APP_DIR/dist"
METADATA_DIR="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:?}/omgithub-web}"
METADATA_FILE="$METADATA_DIR/deployment-output.json"
run_timed mkdir -p "$METADATA_DIR"
PROJECT_DIR="$PROJECT_DIR" BUILT_DIR="$BUILT_DIR" METADATA_FILE="$METADATA_FILE" run_timed node -e 'const fs=require("node:fs"); fs.writeFileSync(process.env.METADATA_FILE, JSON.stringify({project:process.env.PROJECT_DIR,directory:process.env.BUILT_DIR})+"\n")'

# Keep the server in the foreground so the controller can monitor its lifecycle.
run_timed npm exec -- vite preview --host 0.0.0.0 --port "$PORT" --strictPort
