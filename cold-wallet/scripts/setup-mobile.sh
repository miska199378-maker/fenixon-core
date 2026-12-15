#!/usr/bin/env bash
set -euo pipefail
npm install
npm run build
npx cap add android || true
npx cap add ios || true
npx cap sync
echo "Ready! Open Android Studio (npx cap open android) or Xcode (npx cap open ios)"
