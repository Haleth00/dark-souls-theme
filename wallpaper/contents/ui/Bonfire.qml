import QtQuick

Rectangle {
    id: wallpaper

    property bool animated: true
    property real sceneScale: 1
    property bool banked: false

    color: banked ? "#060506" : "#070605"
    clip: true

    Item {
        id: viewport

        // A single texture holds 64 frames. Move it under this clip to animate.
        readonly property int columns: 8
        readonly property int rows: 8
        readonly property bool wide: wallpaper.width >= wallpaper.height * 1.25
        property int frame: 0

        width: Math.min(wallpaper.width, wallpaper.height * (wallpaper.banked ? 0.86 : 1.12))
            * wallpaper.sceneScale
        height: width * 0.8
        anchors.centerIn: parent
        anchors.horizontalCenterOffset: wallpaper.banked && wide ? wallpaper.width * 0.235 : 0
        anchors.verticalCenterOffset: wallpaper.height * (wallpaper.banked ? 0.16 : 0.035)
        clip: true

        Image {
            id: atlas

            source: wallpaper.banked ? "../images/banked-embers.png" : "../images/bonfire.png"
            asynchronous: true
            width: viewport.width * viewport.columns
            height: viewport.height * viewport.rows
            x: -(viewport.frame % viewport.columns) * viewport.width
            y: -Math.floor(viewport.frame / viewport.columns) * viewport.height
        }

        Timer {
            running: wallpaper.animated && wallpaper.visible && atlas.status === Image.Ready
            interval: wallpaper.banked ? 75 : 50
            repeat: true
            onTriggered: viewport.frame = (viewport.frame + 1) % (viewport.columns * viewport.rows)
        }
    }
}
