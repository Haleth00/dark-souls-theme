import QtQuick
import "Fire.js" as Fire

Rectangle {
    id: wallpaper

    property bool animated: true
    property real sceneScale: 1
    property bool banked: false

    color: banked ? "#060506" : "#070605"
    clip: true

    Canvas {
        id: scene

        // Cap the artwork's texture size independently of the monitor resolution.
        readonly property bool wide: wallpaper.width >= wallpaper.height * 1.25
        readonly property real displayWidth: Math.min(
            wallpaper.width, wallpaper.height * (wallpaper.banked ? 0.86 : 1.12)
        ) * wallpaper.sceneScale
        property real elapsed: 0

        width: 900
        height: 720
        scale: displayWidth / width
        anchors.centerIn: parent
        anchors.horizontalCenterOffset: wallpaper.banked && wide ? wallpaper.width * 0.235 : 0
        anchors.verticalCenterOffset: wallpaper.height * (wallpaper.banked ? 0.16 : 0.035)

        onPaint: Fire.paint(getContext("2d"), width, height, elapsed, wallpaper.banked)
        onAvailableChanged: if (available) requestPaint()
    }

    onBankedChanged: scene.requestPaint()

    Timer {
        running: wallpaper.animated && wallpaper.visible && scene.available
        interval: wallpaper.banked ? 65 : 42
        repeat: true

        onTriggered: {
            scene.elapsed += interval / 1000 * (wallpaper.banked ? 0.57 : 1)
            scene.requestPaint()
        }
    }
}
