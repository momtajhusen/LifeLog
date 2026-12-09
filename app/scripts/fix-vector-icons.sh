#!/usr/bin/env bash
# @expo/vector-icons needs RNVI vendor files (Fonts + lib + glyphmaps).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/node_modules/react-native-vector-icons"
DEST="$ROOT/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons"

if [ ! -d "$SRC" ] || [ ! -d "$ROOT/node_modules/@expo/vector-icons" ]; then
  echo "skip fix-vector-icons (packages missing)"
  exit 0
fi

mkdir -p "$DEST"
rm -rf "$DEST/lib" "$DEST/Fonts" "$DEST/glyphmaps"
cp -R "$SRC/lib" "$DEST/lib"
cp -R "$SRC/Fonts" "$DEST/Fonts"
mkdir -p "$DEST/glyphmaps"
cp "$SRC"/glyphmaps/*.json "$DEST/glyphmaps/"
echo "fixed @expo/vector-icons vendor"
