#!/bin/bash
# رِواق — builds ghureifa-<version>.apk from app/ (offline WebView bundle).
# Works locally (uses /workspace/tc toolchain) and on GitHub Actions (uses ANDROID_HOME / JAVA_HOME).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ -n "$ANDROID_HOME" ] && [ -d "$ANDROID_HOME/build-tools" ]; then
  BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
  AJ="$(ls -d "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)"
else
  BT=/workspace/tc/android/build-tools/34.0.0
  AJ=/workspace/tc/android/platforms/android-35/android.jar
  [ -n "$JAVA_HOME" ] || export JAVA_HOME=/workspace/tc/jdk-17.0.21.1+2
fi
export PATH="$JAVA_HOME/bin:$PATH"

VER=$(python3 -c "import json;print(json.load(open('$ROOT/app/data/app.json'))['version'])")
OUT="$ROOT/build"
rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/apk"

# 1. data bundle: data/*.json -> data/bundle.js (so file:// works offline)
python3 "$ROOT/tools/build_data.py" --channels "${CHANNELS_FILE:-$ROOT/app/data/channels.json}"

if command -v node >/dev/null 2>&1; then
  for f in $(find "$ROOT/app" -name "*.js"); do node --check "$f" || { echo "JS syntax error: $f"; exit 1; }; done
  echo "js ok"
fi

# 2. assets
rm -rf "$ROOT/assets" && mkdir -p "$ROOT/assets"
cp -r "$ROOT/app/." "$ROOT/assets/"

# 3. resources
"$BT/aapt2" compile --dir "$ROOT/android/res" -o "$OUT/res.zip"
VC=$(python3 -c "v='$VER'.split('.');v=(v+['0','0','0'])[:3];print(int(v[0])*10000+int(v[1])*100+int(v[2]))")
MAN="$OUT/AndroidManifest.xml"
sed -e "s/android:versionCode=\"[0-9]*\"/android:versionCode=\"$VC\"/" \
    -e "s/android:versionName=\"[^\"]*\"/android:versionName=\"$VER\"/" \
    "$ROOT/android/AndroidManifest.xml" > "$MAN"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AJ" --manifest "$MAN" \
  -R "$OUT/res.zip" --java "$OUT/gen" --min-sdk-version 24 --target-sdk-version 34 --auto-add-overlay

# 4. java -> dex
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 17 -target 17 -classpath "$AJ" -d "$OUT/classes" $(find "$OUT/gen" "$ROOT/android/java" -name '*.java')
"$BT/d8" --lib "$AJ" --min-api 24 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

# 5. package
cd "$OUT" && cp base.apk apk/app.apk
cd "$OUT/apk" && cp "$OUT/dex/classes.dex" . && zip -q app.apk classes.dex
cp -r "$ROOT/assets" assets && zip -q -r app.apk assets
"$BT/zipalign" -f 4 app.apk aligned.apk

# 6. sign - requires a keystore supplied by the environment; never a default
if [ -z "$KEYSTORE_BASE64" ] && [ -z "$KEYSTORE_PATH" ]; then
  echo "ERROR: no keystore. Set KEYSTORE_BASE64 (CI) or KEYSTORE_PATH + KEYSTORE_PASSWORD (local)." >&2
  exit 1
fi
if [ -z "$KEYSTORE_PASSWORD" ]; then
  echo "ERROR: KEYSTORE_PASSWORD is not set." >&2
  exit 1
fi
KS="${KEYSTORE_PATH:-$OUT/signing.jks}"
if [ -n "$KEYSTORE_BASE64" ]; then
  printf '%s' "$KEYSTORE_BASE64" | base64 -d > "$KS"
fi
[ -f "$KS" ] || { echo "ERROR: keystore file not found: $KS" >&2; exit 1; }
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KEYSTORE_PASSWORD" --key-pass "pass:$KEYSTORE_PASSWORD" \
  --out "$OUT/rewaaq-$VER.apk" aligned.apk
"$BT/apksigner" verify "$OUT/rewaaq-$VER.apk"
ls -lh "$OUT/rewaaq-$VER.apk"
