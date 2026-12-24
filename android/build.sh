#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
: "${ANDROID_JAR:?}" "${BUILD_TOOLS:?}" "${KEYSTORE:?}" "${KS_PASS:?}"
work=$(mktemp -d)
mkdir -p "$work"/{classes,assets,res/drawable-nodpi}
cp index.html style.css drawing.js library.js tools.js shapes.js layers.js notes.js notes.css icon*.png app.webmanifest "$work/assets/"
cp -r fonts "$work/assets/"
mkdir -p "$work/res/values"
cp android/theme.xml "$work/res/values/"
cp icon192.png "$work/res/drawable-nodpi/icon.png"
if [ -n "${ECJ:-}" ]; then
  java -jar "$ECJ" -1.8 -proc:none -classpath "$ANDROID_JAR" -d "$work/classes" android/*.java
else
  javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$work/classes" android/*.java
fi
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$work" "$work"/classes/io/github/npdevil007/sketchbook/*.class
"$BUILD_TOOLS/aapt" package -f -M android/AndroidManifest.xml -I "$ANDROID_JAR" -S "$work/res" -A "$work/assets" -F "$work/raw.apk"
zip -jq "$work/raw.apk" "$work/classes.dex"
"$BUILD_TOOLS/zipalign" -f 4 "$work/raw.apk" "$work/aligned.apk"
out=downloads/Sketchbook.apk
version=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' android/AndroidManifest.xml)
release="downloads/Sketchbook-V$version.apk"
test -n "$version" && test ! -e "$release" || { echo "Choose a new version before building"; exit 1; }
"$BUILD_TOOLS/apksigner" sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$out" "$work/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$out"
"$BUILD_TOOLS/aapt" dump badging "$out" | head -12
cp "$out" "$release"
sha256sum downloads/*.apk > "$out.sha256"
