import QtQuick
import QtQuick.Window
import "Fire.js" as Fire

Window {
    id: renderer

    readonly property int frameCount: 64
    property int frame: 0
    property bool banked: false
    property bool capturing: false

    visible: true
    width: 900
    height: 720

    Canvas {
        id: scene

        anchors.fill: parent
        onAvailableChanged: if (available) requestPaint()

        onPaint: {
            if (renderer.capturing)
                return

            Fire.paint(getContext("2d"), width, height, renderer.frame / renderer.frameCount,
                       renderer.banked)
            renderer.capturing = true
            Qt.callLater(renderer.saveFrame)
        }
    }

    function saveFrame() {
        const prefix = banked ? "banked-embers" : "bonfire"
        const name = prefix + "-" + frame.toString().padStart(2, "0") + ".png"

        scene.grabToImage(result => {
            if (!result.saveToFile(name)) {
                console.error("Could not write", name)
                Qt.exit(1)
                return
            }

            ++frame
            if (frame === frameCount) {
                if (banked) {
                    Qt.quit()
                    return
                }
                frame = 0
                banked = true
            }
            capturing = false
            scene.requestPaint()
        }, Qt.size(504, 403))
    }
}
