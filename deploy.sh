#!/usr/bin/env bash
set -euo pipefail
cd ~/DeckVerse-OS
[ -f .env ] && { set -a; source .env; set +a; touch .env.local; grep -q "^VITE_SUPABASE_URL=" .env.local || echo "VITE_SUPABASE_URL=$SUPABASE_URL" >> .env.local; }
if [ -x ./node_modules/.bin/vite ]; then
  npm run build
else
  echo "[INFO] Sem node_modules local — build sera feito direto na Vercel."
fi
B=$(git rev-parse --abbrev-ref HEAD)
git add -A && (git diff --cached --quiet || git commit -m "${1:-chore: deploy vertical 2:3}")
git push origin "$B"
[ "$B" != "main" ] && git push origin "$B:main" --force-with-lease || true
command -v vercel >/dev/null || npm install -g vercel
vercel --prod --yes
for u in $(vercel ls --yes 2>/dev/null | grep -Eo "https://[a-zA-Z0-9.-]+\.vercel\.app" | tail -n +3 || true); do vercel rm "$u" --yes >/dev/null 2>&1 || true; done
