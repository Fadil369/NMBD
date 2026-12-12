#!/usr/bin/env bash
set -euo pipefail

REPO_OWNER="${REPO_OWNER:-fadil369}"
REPO_NAME="${REPO_NAME:-NMBD}"
BRANCH="${BRANCH:-gh-pages}"

if [ ! -d ".git" ]; then
  git init -b "$BRANCH"
else
  git checkout -B "$BRANCH"
fi

git add index.html 404.html logo.png manifest.json sw.js sitemap.xml .nojekyll README.md deploy-gh-pages.sh
git commit -m "Deploy NMBD bilingual portal to $BRANCH" || true

if ! gh repo view "${REPO_OWNER}/${REPO_NAME}" >/dev/null 2>&1; then
  gh repo create "${REPO_OWNER}/${REPO_NAME}" --public     --description "National Movement for Building & Development (الحركة الوطنية للبناء والتنمية) — Bilingual Portal"     --source=. --remote=origin --push
else
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/${REPO_OWNER}/${REPO_NAME}.git"
  git push -u origin "$BRANCH" --force
fi

# Configure GitHub Pages to deploy from the gh-pages branch root
gh api -X POST "repos/${REPO_OWNER}/${REPO_NAME}/pages"   -f "source[branch]=${BRANCH}" -f "source[path]=/" 2>/dev/null || gh api -X PUT "repos/${REPO_OWNER}/${REPO_NAME}/pages"   -f "source[branch]=${BRANCH}" -f "source[path]=/"

echo ""
echo "Deployed! Live URLs (ready in ~60s):"
echo "  Portal:       https://${REPO_OWNER}.github.io/${REPO_NAME}/"
echo "  Google Sites: https://${REPO_OWNER}.github.io/${REPO_NAME}/?gs=1"
