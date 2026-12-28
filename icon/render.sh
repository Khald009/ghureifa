#!/bin/bash
# Renders icon PNGs with headless Chrome
set -e
cd "$(dirname "$0")"
CHROME=/opt/google/chrome/chrome
for s in 512 192 144 96 72 48; do
  cat > /tmp/icon_$s.html <<HTML
<html><head><style>html,body{margin:0;padding:0;background:transparent}img{display:block;width:${s}px;height:${s}px}</style></head>
<body><img src="file:///workspace/yt/icon/icon.svg"></body></html>
HTML
  $CHROME --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=$s,$s --screenshot=/workspace/yt/icon/ic_$s.png /tmp/icon_$s.html >/dev/null 2>&1
done
ls -la /workspace/yt/icon/*.png
