#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
: "${SDK:?Android SDK unavailable}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
for t in aapt2 d8 zipalign apksigner; do test -x "$BT/$t"; done
test -f "$JAR"
OUT="$PWD/output"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT" "$WORK/classes" "$WORK/dex"
"$BT/aapt2" compile --dir app/src/main/res -o "$WORK/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest app/src/main/AndroidManifest.xml \
  --version-code 1 --version-name '1.0.0' --min-sdk-version 26 --target-sdk-version 34 \
  -o "$WORK/base.apk" "$WORK/res.zip"
find app/src/main/java -name '*.java' -print0 | xargs -0 javac -encoding UTF-8 -source 8 -target 8 -classpath "$JAR" -d "$WORK/classes"
jar cf "$WORK/classes.jar" -C "$WORK/classes" .
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$WORK/dex" "$WORK/classes.jar"
(cd "$WORK/dex" && zip -q "$WORK/base.apk" classes*.dex)
"$BT/zipalign" -f 4 "$WORK/base.apk" "$WORK/aligned.apk"
# Optional repository secrets allow future updates to retain the same signing key.
if [[ -n ${SWZ_KEYSTORE_B64:-} ]]; then
  printf '%s' "$SWZ_KEYSTORE_B64" | base64 -d > "$WORK/key.jks"
  : "${SWZ_KEYSTORE_PASSWORD:?Missing keystore password}"
  : "${SWZ_KEY_ALIAS:?Missing alias}"
  : "${SWZ_KEY_PASSWORD:?Missing key password}"
else
  # Per-run test signing key; not stable across CI builds.
  export SWZ_KEYSTORE_PASSWORD=android SWZ_KEY_ALIAS=androiddebugkey SWZ_KEY_PASSWORD=android
  keytool -genkeypair -keystore "$WORK/key.jks" -storetype JKS -storepass "$SWZ_KEYSTORE_PASSWORD" -keypass "$SWZ_KEY_PASSWORD" -alias "$SWZ_KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=SWZ Changli Test,O=SWZ' -noprompt
fi
APK="$OUT/SWZ-Changli-Web.apk"
"$BT/apksigner" sign --ks "$WORK/key.jks" --ks-key-alias "$SWZ_KEY_ALIAS" --ks-pass env:SWZ_KEYSTORE_PASSWORD --key-pass env:SWZ_KEY_PASSWORD --out "$APK" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$APK"
"$BT/zipalign" -c 4 "$APK"
"$BT/aapt2" dump badging "$APK" | sed -n '1,12p'
unzip -tq "$APK"
sha256sum "$APK"
