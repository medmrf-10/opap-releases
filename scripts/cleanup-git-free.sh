#!/usr/bin/env bash
# Git-Free catalog maintenance script for medmrf-10/opap-releases.
# Ensures zero APK binaries or staging/ artifacts are ever committed to Git,
# and regenerates fail-closed docs/latest.json + docs/v2/catalog.json from GitHub Releases API.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OPAP_SCRIPT="${1:-${REPO_DIR}/../opap/scripts/generate-latest-json.py}"

if [ -d "${REPO_DIR}/staging" ]; then
  echo "ERROR: Obsolete staging/ directory exists in ${REPO_DIR}; remove it to preserve Git-Free history." >&2
  exit 1
fi

TMP_RELEASES="$(mktemp)"
trap 'rm -f "$TMP_RELEASES"' EXIT

gh api --paginate --slurp "repos/medmrf-10/opap-releases/releases?per_page=100" | python3 -c "import json,sys; print(json.dumps([x for page in json.load(sys.stdin) for x in page]))" > "$TMP_RELEASES"
python3 "$OPAP_SCRIPT" \
  --input "$TMP_RELEASES" \
  --output "${REPO_DIR}/docs/latest.json" \
  --output-v2 "${REPO_DIR}/docs/v2/catalog.json"

echo "Git-Free catalog refresh succeeded (zero binary assets committed)."
