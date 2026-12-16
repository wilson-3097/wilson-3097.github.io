#!/bin/bash
# Assemble the publishable site into ./dist with world/ at the web root (GitHub Pages serves it as /).
# Only runtime files are copied (compiled .js, html, css, images, fonts, vendor). No compile step: run world/build.sh first when sources change.
# world/ reaches ../shared and ../final; with world/ moved up to the root each of those paths loses one "../".
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/dist"
rm -rf "$out"; mkdir -p "$out/shared" "$out/final/fonts"
rsync -a --prune-empty-dirs \
  --exclude='*.bak*' --exclude='_stub-*' --exclude='sections/system/' --exclude='run.html' --exclude='run.js' --exclude='orld.css' \
  --include='*/' --include='*.js' --include='*.html' --include='*.css' --include='*.webp' --include='*.svg' --include='LICENSE*' --exclude='*' \
  "$here/world/" "$out/"
rsync -a --include='content.js' --include='fonts/***' --include='assets/***' --exclude='*' "$here/shared/" "$out/shared/"
cp "$here/final/fonts/bricolage.woff2" "$out/final/fonts/"
touch "$out/.nojekyll"
# path rewrite, by depth below the new root (vendor/ has no outside paths and is left alone)
find "$out" -type f \( -name '*.js' -o -name '*.html' -o -name '*.css' \) -not -path "$out/vendor/*" -not -path "$out/shared/*" | while read -r f; do
  rel="${f#"$out"/}"; d="$(awk -F/ '{print NF-1}' <<<"$rel")"
  D="$d" perl -pi -e 'my $d=$ENV{D}; my $to=$d? ("../" x $d) : "./"; my $n=$d+1; s{(?<![./])(?:\.\./){$n}(shared|final)/}{$to$1/}g' "$f"
done
perl -pi -e 's{\.\./shared/}{./shared/}g' "$out/shared/content.js" # page-relative links inside the content (the résumé)
echo "dist ok: $(find "$out" -type f | wc -l | tr -d ' ') files, $(du -sh "$out" | cut -f1)"
