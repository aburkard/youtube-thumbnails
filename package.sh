#!/bin/sh
set -eu
cd "$(dirname "$0")"

version=$(node -p "require('./manifest.json').version")
mkdir -p dist
stage=$(mktemp -d "$(pwd)/dist/build.XXXXXX")
trap 'rm -rf "$stage"' EXIT

mkdir "$stage/icons"
cp manifest.json content.js settings.js popup.html popup.css popup.js "$stage/"
cp icons/16.png icons/32.png icons/48.png icons/128.png "$stage/icons/"

build() {
  archive="youtube-neutral-thumbnails-$1-$version.zip"
  (
    cd "$stage"
    zip -q -X "$archive" manifest.json content.js settings.js popup.html popup.css popup.js icons/*.png
  )
  mv "$stage/$archive" "dist/$archive"
}

build chrome

node - "$stage/manifest.json" <<'JS'
const fs = require('node:fs');
const file = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));

manifest.browser_specific_settings = {
  gecko: {
    id: 'neutral-thumbnails@aburkard',
    strict_min_version: '142.0',
    data_collection_permissions: { required: ['none'] }
  }
};

fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
JS

build firefox
