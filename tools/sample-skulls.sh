#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
image="$root/skull-studies.png"
temp_file="$(mktemp)"
trap 'rm -f -- "$temp_file"' EXIT

# Preserve the original study. Remove only edge-connected black when sampling
# so the dark interiors of the eyes and nose remain part of the skull.
sample() {
    local name="$1" crop="$2"
    printf 'var %s = [\n' "$name"
    "${MAGICK:-magick}" "$image" -crop "$crop" +repage -alpha set -fuzz 4% \
        -fill none -draw 'alpha 0,0 floodfill' -trim +repage \
        -grayscale Rec709Luma -channel RGBA -filter Box -resize '48x48!' +channel \
        -depth 8 rgba:- |
    od -A n -v -t u1 -w4 |
    awk '{
        shade = int(($1 / 255) ^ 0.82 * 12.4)
        row = row ($4 < 90 ? "." : substr("0123456789ab", 1 + (shade > 11 ? 11 : shade), 1))
        if (NR % 48 == 0) {
            printf "    \"%s\"%s\n", row, NR == 2304 ? "" : ","
            row = ""
        }
    }
    END { if (NR != 2304) exit 1 }'
    printf ']\n'
}

{
    printf '.pragma library\n\n'
    sample left '768x1024+0+0'
    printf '\n'
    sample right '768x1024+768+0'
} > "$temp_file"
install -m644 "$temp_file" "$root/SkullStudies.js"
