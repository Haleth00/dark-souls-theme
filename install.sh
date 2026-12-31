#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
data_dir="${XDG_DATA_HOME:-$HOME/.local/share}"
theme_id=io.github.ashandember.desktop
wallpaper_id=io.github.ashandember.wallpaper
mode="${1:-desktop}"

case "$mode" in
    desktop|--install-only|--lock-screen) ;;
    *) printf 'Usage: %s [--install-only | --lock-screen]\n' "$0" >&2; exit 2 ;;
esac

command -v kpackagetool6 >/dev/null

if [[ "$mode" == desktop ]]; then
    for tool in plasma-apply-lookandfeel plasma-apply-colorscheme kreadconfig6; do
        command -v "$tool" >/dev/null
    done
    if command -v qdbus6 >/dev/null; then
        qdbus_tool=qdbus6
    else
        qdbus_tool=qdbus
        command -v "$qdbus_tool" >/dev/null
    fi

    plasma_script() {
        "$qdbus_tool" org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript "$1"
    }

    desktop_count="$(plasma_script 'print(desktops().length)')"
    if [[ ! "$desktop_count" =~ ^[1-9][0-9]*$ ]]; then
        printf 'Run this from a terminal in your Plasma session.\n' >&2
        exit 1
    fi

fi

backup_settings() {
    config_dir="${XDG_CONFIG_HOME:-$HOME/.config}"
    state_dir="${XDG_STATE_HOME:-$HOME/.local/state}/ash-and-ember"
    mkdir -p -- "$state_dir"
    backup="$(mktemp -d "$state_dir/backup.XXXXXXXX")"
    for file in "$@"; do
        if [[ -f "$config_dir/$file" ]]; then
            cp -p -- "$config_dir/$file" "$backup/"
        fi
    done
    printf 'Settings backup directory: %s\n' "$backup"
}

install_package() {
    local type="$1" id="$2" source="$3" package_root="$4"
    local action=--install
    if [[ -f "$package_root/$id/metadata.json" ]]; then
        action=--upgrade
    fi
    kpackagetool6 --type "$type" "$action" "$source"
}

if [[ "$mode" == --lock-screen ]]; then
    command -v kwriteconfig6 >/dev/null
    command -v kreadconfig6 >/dev/null
    backup_settings kscreenlockerrc
elif [[ "$mode" == desktop ]]; then
    backup_settings kdeglobals plasmarc kwinrc plasma-org.kde.plasma.desktop-appletsrc
fi

install_package Plasma/Wallpaper "$wallpaper_id" "$root/wallpaper" "$data_dir/plasma/wallpapers"

if [[ "$mode" == --lock-screen ]]; then
    variant_group=(--file kscreenlockerrc --group Greeter --group Wallpaper
                   --group "$wallpaper_id" --group General)
    kwriteconfig6 "${variant_group[@]}" --key Variant 1
    kwriteconfig6 --file kscreenlockerrc --group Greeter --key WallpaperPlugin "$wallpaper_id"

    selected_wallpaper="$(kreadconfig6 --file kscreenlockerrc --group Greeter --key WallpaperPlugin)"
    selected_variant="$(kreadconfig6 "${variant_group[@]}" --key Variant)"
    if [[ "$selected_wallpaper" != "$wallpaper_id" || "$selected_variant" != 1 ]]; then
        printf 'KDE did not report the Banked embers lock-screen wallpaper as selected.\n' >&2
        exit 1
    fi
    printf 'Ash & Ember (Banked embers) will appear the next time you lock your screen.\n'
    exit 0
fi

install -Dm644 -- "$root/colors/AshAndEmber.colors" "$data_dir/color-schemes/AshAndEmber.colors"
install_package Plasma/LookAndFeel "$theme_id" "$root/theme" "$data_dir/plasma/look-and-feel"

if [[ "$mode" == desktop ]]; then
    plasma-apply-lookandfeel --apply "$theme_id"
    plasma-apply-colorscheme AshAndEmber

    active="$(plasma_script "
        const plugin = '$wallpaper_id';
        const desktopsToUpdate = desktops();
        for (const desktop of desktopsToUpdate) {
            desktop.wallpaperPlugin = plugin;
        }
        print(desktopsToUpdate.filter(desktop => desktop.wallpaperPlugin === plugin).length);
    ")"
    if [[ "$active" != "$desktop_count" ]]; then
        printf 'Plasma reported %s of %s desktops using the wallpaper.\n' "$active" "$desktop_count" >&2
        exit 1
    fi

    selected_theme="$(kreadconfig6 --file kdeglobals --group KDE --key LookAndFeelPackage)"
    selected_colors="$(kreadconfig6 --file kdeglobals --group General --key ColorScheme)"
    window_color="$(kreadconfig6 --file kdeglobals --group Colors:Window --key BackgroundNormal)"
    if [[ "$selected_theme" != "$theme_id" || "$selected_colors" != AshAndEmber || "$window_color" != 23,19,17 ]]; then
        printf 'Plasma did not report both the global theme and color scheme as active.\n' >&2
        exit 1
    fi
    printf 'Ash & Ember is active on %s Plasma desktops.\n' "$active"
fi
