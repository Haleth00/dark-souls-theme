#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
temp_dir="$(mktemp -d)"
trap 'rm -rf -- "$temp_dir"' EXIT

cd -- "$temp_dir"
export QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software
"${QT_QML:-qml}" "$root/tools/render-cells.qml"
"${QT_QML:-qml}" "$root/tools/render-frames.qml"

"${QSB:-qsb}" --qt6 --qsbversion 65 -o bonfire.frag.qsb "$root/tools/bonfire.frag"

for scene in bonfire banked-embers; do
    frames=("$scene"-[0-9][0-9].png)
    if [[ "${#frames[@]}" != 64 ]]; then
        printf 'Expected 64 frames for %s\n' "$scene" >&2
        exit 1
    fi
    "${MAGICK:-magick}" montage "${frames[@]}" -tile 8x8 -geometry +0+0 -alpha off "$scene.png"
done

install -Dm644 bonfire.frag.qsb "$root/wallpaper/contents/shaders/bonfire.frag.qsb"
install -Dm644 glyphs.png "$root/wallpaper/contents/images/glyphs.png"
for scene in bonfire banked-embers; do
    install -Dm644 "$scene.png" "$root/wallpaper/contents/images/$scene.png"
    install -Dm644 "$scene-cells.png" "$root/wallpaper/contents/images/$scene-cells.png"
done
