#!/usr/bin/env bash
# 不用 Gradle 构建带签名的 APK：aapt2 -> javac -> d8 -> zipalign -> apksigner
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
MANIFEST="$ROOT/AndroidManifest.xml"
OUT="$ROOT/build"
DIST="$ROOT/dist"

VERSION_NAME="$(grep -o 'android:versionName="[^"]*"' "$MANIFEST" | head -1 | sed 's/.*="//; s/"$//')"
VERSION_CODE="$(grep -o 'android:versionCode="[^"]*"' "$MANIFEST" | head -1 | sed 's/.*="//; s/"$//')"
MIN_SDK=24
TARGET_SDK=34

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK" ]; then
  echo "error: 请设置 ANDROID_HOME 或 ANDROID_SDK_ROOT 指向 Android SDK" >&2
  exit 1
fi

BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
PLATFORM_DIR="$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1)"
if [ -z "$BT" ] || [ -z "$PLATFORM_DIR" ]; then
  echo "error: 未找到 build-tools 或 platforms，请先用 sdkmanager 安装" >&2
  exit 1
fi
ANDROID_JAR="$PLATFORM_DIR/android.jar"

JAVA_BIN="${JAVA_HOME:+$JAVA_HOME/bin/}java"
JAVAC_BIN="${JAVA_HOME:+$JAVA_HOME/bin/}javac"
KEYTOOL_BIN="${JAVA_HOME:+$JAVA_HOME/bin/}keytool"
command -v "$JAVA_BIN" >/dev/null 2>&1 || { echo "error: 找不到 java，请设置 JAVA_HOME 或加入 PATH" >&2; exit 1; }

KEYSTORE="${KEYSTORE:-$ROOT/keystore/chatdemo-release.jks}"
KEY_ALIAS="${KEY_ALIAS:-chatdemo}"
KEYSTORE_PASS="${KEYSTORE_PASS:-chatdemo2024}"
KEY_PASS="${KEY_PASS:-${KEYSTORE_PASS}}"
KEY_DNAME="${KEY_DNAME:-CN=ChatDemo, OU=Mobile, O=ChatDemo, L=Shanghai, ST=Shanghai, C=CN}"

echo "== 环境"
echo "   build-tools : $BT"
echo "   platform    : $PLATFORM_DIR"
echo "   version     : $VERSION_NAME ($VERSION_CODE)"

rm -rf "$OUT"
mkdir -p "$OUT/classes" "$OUT/dex" "$DIST"

echo "== 1/7 编译资源"
"$BT/aapt2" compile --dir "$ROOT/res" -o "$OUT/res.zip"

echo "== 2/7 链接资源与 assets"
"$BT/aapt2" link -o "$OUT/app-unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$MANIFEST" \
  -R "$OUT/res.zip" \
  -A "$ROOT/assets" \
  --auto-add-overlay \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME"

echo "== 3/7 编译 Java"
"$JAVAC_BIN" -encoding UTF-8 -source 8 -target 8 -nowarn \
  -classpath "$ANDROID_JAR" -d "$OUT/classes" \
  $(find "$ROOT/src" -name "*.java" | tr "\n" " ")

echo "== 4/7 dex (d8)"
"$JAVA_BIN" -Xmx1024m -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 \
  --release --min-api "$MIN_SDK" --lib "$ANDROID_JAR" \
  --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class" | tr "\n" " ")

echo "== 5/7 把 classes.dex 写入 APK"
python - "$OUT/app-unsigned.apk" "$OUT/dex/classes.dex" <<'PY'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, "a", zipfile.ZIP_DEFLATED) as archive:
    archive.write(dex, "classes.dex")
print("classes.dex added")
PY

echo "== 6/7 zipalign"
"$BT/zipalign" -f -p 4 "$OUT/app-unsigned.apk" "$OUT/app-aligned.apk"

echo "== 7/7 签名"
mkdir -p "$(dirname "$KEYSTORE")"
if [ ! -f "$KEYSTORE" ]; then
  echo "   生成新的 keystore: $KEYSTORE"
  "$KEYTOOL_BIN" -genkeypair -v \
    -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEYSTORE_PASS" -keypass "$KEY_PASS" \
    -dname "$KEY_DNAME"
fi

APK="$DIST/ChatDemo-$VERSION_NAME.apk"
"$JAVA_BIN" -jar "$BT/lib/apksigner.jar" sign \
  --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEYSTORE_PASS" --key-pass "pass:$KEY_PASS" \
  --v1-signing-enabled true --v2-signing-enabled true \
  --out "$APK" "$OUT/app-aligned.apk"

"$JAVA_BIN" -jar "$BT/lib/apksigner.jar" verify --print-certs "$APK"
ls -lh "$APK"
echo "done: $APK"
