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

# Keep compact legacy releases.json synchronized for pre-v3.0 installed clients
# (APK assets only — excludes OPAPDL15 XZ patches incompatible with legacy OPAPDLT1 patchers)
python3 - "$TMP_RELEASES" "${REPO_DIR}/docs/releases.json" << 'PY'
import json, pathlib, sys
raw = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
out = []
for rel in raw:
    if rel.get("draft") or rel.get("prerelease"):
        continue
    tag = str(rel.get("tag_name") or "")
    if not tag or tag.lower().startswith("filesop-"):
        continue
    assets = [
        {
            "name": a.get("name", ""),
            "browser_download_url": a.get("browser_download_url", ""),
            "size": a.get("size", 0),
            "content_type": a.get("content_type", ""),
        }
        for a in (rel.get("assets") or [])
        if str(a.get("name") or "").lower().endswith(".apk")
    ]
    if not assets:
        continue
    out.append({
        "tag_name": tag,
        "name": rel.get("name") or tag,
        "draft": False,
        "prerelease": False,
        "published_at": rel.get("published_at") or "",
        "html_url": rel.get("html_url") or "",
        "body": rel.get("body") or "",
        "assets": assets,
    })
dest = pathlib.Path(sys.argv[2])
dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"Wrote legacy {dest} ({dest.stat().st_size:,}B, {len(out)} releases)")
PY

echo "Git-Free catalog refresh succeeded (zero binary assets committed)."
