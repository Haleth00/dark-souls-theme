#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
temp_dir="$(mktemp -d)"
trap 'rm -rf -- "$temp_dir"' EXIT

cd -- "$temp_dir"
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software "${QT_QML:-qml}" "$root/tools/render-frames.qml"

for scene in bonfire banked-embers; do
    frames=("$scene"-[0-9][0-9].png)
    if [[ "${#frames[@]}" != 64 ]]; then
        printf 'Expected 64 frames for %s\n' "$scene" >&2
        exit 1
    fi
    "${MAGICK:-magick}" montage "${frames[@]}" -tile 8x8 -geometry +0+0 -alpha off "$scene.png"
    install -Dm644 "$scene.png" "$root/wallpaper/contents/images/$scene.png"
done
