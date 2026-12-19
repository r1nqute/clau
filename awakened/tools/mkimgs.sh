#!/bin/sh
# img/*.webp 목록으로 js/imgs.js를 만든다 (빈 파일은 뺀다)
cd "$(dirname "$0")/.." || exit 1
keys=$(ls img/*.webp 2>/dev/null | sed -E 's#img/(.*)\.webp#\1#' | grep -v '^$' | while read k; do [ -s "img/$k.webp" ] && printf "'%s', " "$k"; done)
printf "/* 각성 연대기 — 들어 있는 그림 목록 (자동 생성) */\nconst IMG_KEYS = [%s];\n" "$(echo "$keys" | sed 's/, $//')" > js/imgs.js
