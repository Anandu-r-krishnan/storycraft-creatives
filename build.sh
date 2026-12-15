#!/bin/bash
# StoryCraft Creatives build script.
#   ./build.sh            build everything for the version in VERSION (Mac app, DMG, web app, signed update)
#   ./build.sh web        build only the web app into dist/web (used by GitHub Pages)
#   ./build.sh mac        build only the Mac app into dist/mac (no DMG, no signing) for a quick try
#   ./build.sh page       only join the page parts in src into dist/index.html
#   ./build.sh test       run the automatic tests (also run before every full build)
#   ./build.sh keygen     one time: make the update signing key (kept in this Mac's Keychain)
#   ./build.sh backup-key   save a password-protected copy of the signing key (restore-key FILE puts it on a new Mac)
#   ./build.sh icons      redraw the icons from mac/mark.png
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$PWD
VERSION=$(tr -d ' \n' < VERSION)
SHELL_VERSION=$(tr -d ' \n' < mac/SHELL_VERSION)
# oldest Mac shell that can run this web bundle (new shell calls are feature-checked in the page)
MIN_SHELL=$(tr -d ' \n' < mac/MIN_SHELL 2>/dev/null || echo 1)
REPO=$(tr -d ' \n' < REPO)
DIST=$ROOT/dist
TOOLS=$DIST/.tools
APP="StoryCraft Creatives"

say() { printf '\033[1;36m==> %s\033[0m\n' "$*"; }

# The app page is kept in parts (src/page.html is the outline). This puts them together in dist/index.html.
join_page() { mkdir -p "$DIST"; /usr/bin/python3 tools/join.py "$DIST/index.html"; }

# index.html for a platform: the app page with its platform layer loaded first.
page() { # $1 = out file, $2 = extra head html
  join_page
  perl -0pe 's/<head>/<head>\n<meta name="storycraft-version" content="'"$VERSION"'">\n<script src="platform.js"><\/script>\n'"$(printf '%s' "$2" | sed 's/[\/&]/\\&/g')"'/' "$DIST/index.html" > "$1"
  grep -q 'src="platform.js"' "$1" || { echo "could not add platform.js to the page"; exit 1; }
}

sign_tool() {
  mkdir -p "$TOOLS"
  [ "$TOOLS/sign" -nt tools/sign.swift ] 2>/dev/null || swiftc -O tools/sign.swift -o "$TOOLS/sign"
}

build_web() {
  say "Web app $VERSION"
  rm -rf "$DIST/web"; mkdir -p "$DIST/web"
  page "$DIST/web/index.html" '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="StoryCraft"><meta name="theme-color" content="#4DB6C4">'
  perl -0pi -e 's#<script src="platform.js"></script>#<script src="config.js"></script>\n<script src="platform.js"></script>#' "$DIST/web/index.html"
  cp web/platform.js web/config.js web/manifest.webmanifest "$DIST/web/"
  cp -R web/icons "$DIST/web/icons"
  sed "s/__VERSION__/$VERSION/" web/sw.js > "$DIST/web/sw.js"
  touch "$DIST/web/.nojekyll"
}

build_mac() {
  say "Mac app $VERSION (shell $SHELL_VERSION)"
  local B="$DIST/mac/$APP.app"
  rm -rf "$DIST/mac"; mkdir -p "$B/Contents/MacOS" "$B/Contents/Resources/web"
  # the web bundle used inside the Mac app (also shipped as the update)
  page "$B/Contents/Resources/web/index.html" '<meta name="storycraft-shell" content="'"$SHELL_VERSION"'">'
  cp mac/platform.js "$B/Contents/Resources/web/"
  # native shell, for Apple silicon and Intel Macs
  swiftc -O -target arm64-apple-macos12 mac/main.swift -o "$DIST/mac/sc-arm64"
  swiftc -O -target x86_64-apple-macos14 mac/main.swift -o "$DIST/mac/sc-x86_64"
  lipo -create "$DIST/mac/sc-arm64" "$DIST/mac/sc-x86_64" -output "$B/Contents/MacOS/StoryCraft Creatives"
  rm "$DIST/mac/sc-arm64" "$DIST/mac/sc-x86_64"
  # icon
  local IS="$DIST/mac/icon.iconset"; mkdir -p "$IS"
  for s in 16 32 128 256 512; do
    sips -z $s $s mac/icon-1024.png --out "$IS/icon_${s}x${s}.png" >/dev/null
    sips -z $((s*2)) $((s*2)) mac/icon-1024.png --out "$IS/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$IS" -o "$B/Contents/Resources/AppIcon.icns"; rm -rf "$IS"
  sed -e "s/__VERSION__/$VERSION/g" -e "s/__SHELL__/$SHELL_VERSION/g" -e "s#__REPO__#$REPO#g" \
      -e "s#__PUBKEY__#$(tr -d ' \n' < keys/update-public-key.txt)#g" mac/Info.plist > "$B/Contents/Info.plist"
  # ad-hoc signature: required on Apple silicon; not an Apple developer signature
  codesign --force --deep --sign - "$B"
}

case "${1:-all}" in
  keygen)
    sign_tool
    "$TOOLS/sign" keygen > keys/update-public-key.txt
    say "New key saved in this Mac's Keychain. Public key written to keys/update-public-key.txt (commit it)."
    ;;
  backup-key) exec ./tools/key-backup.sh backup "${2:-}" ;;
  restore-key) exec ./tools/key-backup.sh restore "${2:-}" ;;
  icons)
    swiftc tools/icon.swift -o "$DIST/.icon" 2>/dev/null || { mkdir -p "$DIST"; swiftc tools/icon.swift -o "$DIST/.icon"; }
    "$DIST/.icon" mac/mark.png web/icons; mv web/icons/mac.png mac/icon-1024.png
    ;;
  web) build_web ;;
  mac) build_mac ;;
  page) join_page ;;
  test) ./tests/run.sh ;;
  all)
    [ -s keys/update-public-key.txt ] || { echo "No signing key yet: run ./build.sh keygen first"; exit 1; }
    sign_tool
    [ "$("$TOOLS/sign" pubkey)" = "$(tr -d ' \n' < keys/update-public-key.txt)" ] || { echo "The Keychain key does not match keys/update-public-key.txt"; exit 1; }
    say "Tests"; ./tests/run.sh || { echo "A test failed, so nothing was built."; exit 1; }
    build_web; build_mac
    OUT="$DIST/release-$VERSION"; rm -rf "$OUT"; mkdir -p "$OUT"
    say "Update bundle"
    (cd "$DIST/mac/$APP.app/Contents/Resources/web" && COPYFILE_DISABLE=1 zip -qrX "$OUT/mac-web-bundle.zip" .)
    SHA=$(shasum -a 256 "$OUT/mac-web-bundle.zip" | cut -d' ' -f1)
    NOTES=$( [ -f "notes/$VERSION.txt" ] && cat "notes/$VERSION.txt" || echo "" )
    /usr/bin/python3 - "$OUT/update.json" "$VERSION" "$SHA" "${MIN_SHELL:-1}" "$NOTES" <<'PY'
import json, sys
out, v, sha, shell, notes = sys.argv[1:6]
json.dump({"version": v, "minShell": int(shell), "notes": notes.strip(),
           "mac": {"file": "mac-web-bundle.zip", "sha256": sha}}, open(out, "w"), indent=1)
PY
    "$TOOLS/sign" sign "$OUT/update.json"
    "$TOOLS/sign" verify "$OUT/update.json" "$(cat keys/update-public-key.txt)"
    say "DMG"
    STAGE="$DIST/dmg"; rm -rf "$STAGE"; mkdir -p "$STAGE"
    cp -R "$DIST/mac/$APP.app" "$STAGE/"; ln -s /Applications "$STAGE/Applications"
    hdiutil create -quiet -volname "$APP $VERSION" -srcfolder "$STAGE" -ov -format UDZO "$OUT/StoryCraft-Creatives-$VERSION.dmg"
    rm -rf "$STAGE"
    say "Done. Upload everything in $OUT to a GitHub release tagged v$VERSION:"
    ls -1 "$OUT"
    ;;
  *) echo "usage: ./build.sh [all|web|mac|page|test|keygen|backup-key|restore-key|icons]"; exit 1 ;;
esac
