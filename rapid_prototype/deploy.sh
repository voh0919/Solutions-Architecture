#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "==> Building React frontend..."
cd "$SCRIPT_DIR"
npm install
npm run build

echo "==> Copying dist/ into server/..."
rm -rf "$SCRIPT_DIR/server/dist"
cp -r "$SCRIPT_DIR/dist" "$SCRIPT_DIR/server/dist"

echo "==> Creating deployment zip..."
cd "$SCRIPT_DIR/server"
zip -r ../deploy.zip . \
  --exclude "node_modules/*" \
  --exclude ".env" \
  --exclude "uploads/*" \
  --exclude "get-refresh-token.mjs" \
  --exclude "prisma.config.ts" \
  --exclude "service-account-key.json" \
  --exclude "*.log" \
  --exclude ".elasticbeanstalk/*" \
  -x "*.DS_Store"

# Explicitly include hidden dirs to ensure they're in the zip
zip -r ../deploy.zip .ebextensions/
zip -r ../deploy.zip .platform/

echo ""
echo "==> deploy.zip created at: $SCRIPT_DIR/deploy.zip"
echo ""
echo "Next steps:"
echo "  1. cd $SCRIPT_DIR/server"
echo "  2. eb init          (first time only)"
echo "  3. eb create        (first time only)"
echo "  4. eb setenv DATABASE_URL=... GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... GOOGLE_REDIRECT_URI=... GOOGLE_REFRESH_TOKEN=..."
echo "  5. eb deploy --label \$(date +%Y%m%d-%H%M%S)"
