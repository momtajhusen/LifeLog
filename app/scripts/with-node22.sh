#!/usr/bin/env bash
# Expo SDK 58 needs Node >= 22 (Promise.withResolvers).
set -euo pipefail

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1090
  . "$NVM_DIR/nvm.sh"
  nvm use 22 >/dev/null
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "LifeLog app needs Node.js >= 22 (found $(node -v))."
  echo "Run: nvm install 22 && nvm alias default 22"
  exit 1
fi

exec "$@"
