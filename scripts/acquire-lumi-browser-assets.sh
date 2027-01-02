#!/usr/bin/env bash
set -euo pipefail

OUT="${1:?usage: acquire-lumi-browser-assets.sh OUTPUT_DIR}"
CORE_REF="2aeb0b83fa603e331381b3a6b8bf42c3773ba140"
EDITOR_REF="ae7fdd2f9d230ee4a47859a08f1de8641a26bdaa"
LUMI_REF="26e254d5d1d6850a6137976f9b926822f518d5ae"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

rm -rf "$OUT"
mkdir -p "$OUT/core" "$OUT/editor" "$OUT/provenance"

download_archive() {
  local repo="$1" ref="$2" dest="$3"
  curl --fail --location --retry 3 --retry-delay 2 --silent --show-error \
    "https://codeload.github.com/${repo}/legacy.tar.gz/${ref}" -o "$dest"
  test -s "$dest"
}

download_archive "h5p/h5p-php-library" "$CORE_REF" "$WORK/core.tar.gz"
download_archive "h5p/h5p-editor-php-library" "$EDITOR_REF" "$WORK/editor.tar.gz"

tar -xzf "$WORK/core.tar.gz" -C "$OUT/core" --strip-components=1 --no-same-owner --no-same-permissions
tar -xzf "$WORK/editor.tar.gz" -C "$OUT/editor" --strip-components=1 --no-same-owner --no-same-permissions

curl --fail --location --retry 3 --silent --show-error \
  "https://raw.githubusercontent.com/LumiEducation/H5P-Nodejs-library/${LUMI_REF}/packages/h5p-server/src/playerAssetList.json" \
  -o "$OUT/provenance/playerAssetList.json"
curl --fail --location --retry 3 --silent --show-error \
  "https://raw.githubusercontent.com/LumiEducation/H5P-Nodejs-library/${LUMI_REF}/packages/h5p-server/src/editorAssetList.json" \
  -o "$OUT/provenance/editorAssetList.json"

sha256sum "$WORK/core.tar.gz" "$WORK/editor.tar.gz" > "$OUT/provenance/source-archives.sha256"
cat > "$OUT/provenance/source-refs.json" <<EOF
{
  "schemaVersion": 1,
  "core": {
    "repository": "h5p/h5p-php-library",
    "ref": "$CORE_REF",
    "archive": "https://codeload.github.com/h5p/h5p-php-library/legacy.tar.gz/$CORE_REF",
    "licenseMetadata": "GPL-3.0"
  },
  "editor": {
    "repository": "h5p/h5p-editor-php-library",
    "ref": "$EDITOR_REF",
    "archive": "https://codeload.github.com/h5p/h5p-editor-php-library/legacy.tar.gz/$EDITOR_REF",
    "composerLicenseMetadata": "GPL-3.0",
    "readmeLicenseStatement": "MIT for code; Apache-2.0 for Open Sans font",
    "licenseReview": "UNRESOLVED_METADATA_CONFLICT"
  },
  "lumi": {
    "repository": "LumiEducation/H5P-Nodejs-library",
    "ref": "$LUMI_REF",
    "coreApiTarget": "1.28"
  },
  "scope": "local synthetic PoC asset acquisition only; no legal clearance, browser compatibility acceptance, redistribution approval, or production deployment"
}
EOF
