import QtQuick
import "Fire.js" as Fire

Rectangle {
    id: wallpaper

    property bool animated: true
    property real sceneScale: 1

    color: "#070605"
    clip: true

    Canvas {
        id: scene

        // Cap the artwork's texture size independently of the monitor resolution.
        readonly property real displayWidth: Math.min(wallpaper.width,
                                                      wallpaper.height * 1.12) * wallpaper.sceneScale
        property real elapsed: 0

        width: 900
        height: 720
        scale: displayWidth / width
        anchors.centerIn: parent
        anchors.verticalCenterOffset: wallpaper.height * 0.035

        onPaint: Fire.paint(getContext("2d"), width, height, elapsed)
        onAvailableChanged: if (available) requestPaint()
    }

    Timer {
        running: wallpaper.animated && wallpaper.visible && scene.available
        interval: 42
        repeat: true

        // The slow flicker reads well at 24 fps and leaves time for the shell UI.
        onTriggered: {
            scene.elapsed += interval / 1000
            scene.requestPaint()
        }
    }
}
