#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
PORT="${PORT:-3000}"
if [[ -z "${APP_URL:-}" && -f "$OPENCODE_WEB_DIR/app-url" ]]; then
  IFS= read -r APP_URL < "$OPENCODE_WEB_DIR/app-url"
fi
PREVIEW_HOST="${APP_URL#*://}"
PREVIEW_HOST="${PREVIEW_HOST%%/*}"
if [[ -n "$PREVIEW_HOST" ]]; then
  __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS="$PREVIEW_HOST"
  export __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS
fi
export PROJECT_DIR OPENCODE_WEB_DIR PORT
cd "$PROJECT_DIR"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed npm ci --no-audit --no-fund
run_timed npm run build
run_timed node --input-type=module -e '
  import { mkdirSync, writeFileSync } from "node:fs";
  import { resolve } from "node:path";
  const project = resolve(process.env.PROJECT_DIR);
  const directory = resolve(project, "dist");
  mkdirSync(process.env.OPENCODE_WEB_DIR, { recursive: true });
  writeFileSync(resolve(process.env.OPENCODE_WEB_DIR, "deployment-output.json"), JSON.stringify({ project, directory }));
'

# Keep the preview server in the foreground for the controller's tmux lifecycle.
run_timed node "$PROJECT_DIR/node_modules/vite/bin/vite.js" preview --host 0.0.0.0 --port "$PORT" --strictPort
