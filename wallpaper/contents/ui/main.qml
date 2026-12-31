import QtQuick
import org.kde.plasma.plasmoid

WallpaperItem {
    id: wallpaper

    accentColor: "#e5aa62"

    Bonfire {
        anchors.fill: parent
        animated: wallpaper.configuration.Animate
        sceneScale: wallpaper.configuration.Scale / 100
        banked: wallpaper.configuration.Variant === 1
    }
}
