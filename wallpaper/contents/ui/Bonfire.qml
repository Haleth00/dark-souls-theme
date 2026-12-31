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

        readonly property int columns: 8
        readonly property int rows: 8
        readonly property bool wide: wallpaper.width >= wallpaper.height * 1.25
        readonly property string sceneName: wallpaper.banked ? "banked-embers" : "bonfire"
        readonly property int graphicsApi: GraphicsInfo.api
        readonly property bool shadersAvailable: graphicsApi === GraphicsInfo.OpenGL
            || graphicsApi === GraphicsInfo.Vulkan
        readonly property bool useBitmap: (!shadersAvailable && graphicsApi !== GraphicsInfo.Unknown)
            || !!(sharpScene.item && sharpScene.item.failed)
        readonly property int frameCount: columns * rows
        readonly property int frame: tick % frameCount
        readonly property real firelight: {
            const progress = tick / (frameCount * 4)
            const rise = Math.max(0, Math.min(1, (progress - 0.055) / 0.250))
            const fall = Math.max(0, Math.min(1, (progress - 0.755) / 0.215))
            return rise * rise * (3 - 2 * rise) * (1 - fall * fall * (3 - 2 * fall))
        }
        property int tick: frameCount + 24

        width: Math.min(wallpaper.width, wallpaper.height * (wallpaper.banked ? 0.86 : 1.12))
            * wallpaper.sceneScale
        height: width * 0.8
        anchors.centerIn: parent
        anchors.horizontalCenterOffset: wallpaper.banked && wide ? wallpaper.width * 0.235 : 0
        anchors.verticalCenterOffset: wallpaper.height * (wallpaper.banked ? 0.16 : 0.035)
        clip: true

        Loader {
            id: sharpScene

            anchors.fill: parent
            active: viewport.shadersAvailable
            sourceComponent: ShaderEffect {
                id: effect

                readonly property bool failed: status === ShaderEffect.Error
                    || cells.status === Image.Error || glyphs.status === Image.Error
                readonly property bool ready: !failed
                    && cells.status === Image.Ready && glyphs.status === Image.Ready

                readonly property Image cellTexture: cells
                readonly property Image glyphTexture: glyphs
                readonly property vector2d gridSize: Qt.vector2d(
                    cells.sourceSize.width / viewport.columns,
                    (cells.sourceSize.height - 1) / viewport.rows)
                readonly property vector2d frameTile: Qt.vector2d(
                    viewport.frame % viewport.columns, Math.floor(viewport.frame / viewport.columns))
                readonly property real phase: viewport.frame / viewport.frameCount
                readonly property real firelight: viewport.firelight
                readonly property vector2d glyphAtlasSize: Qt.vector2d(
                    glyphs.sourceSize.width, glyphs.sourceSize.height)

                visible: ready
                fragmentShader: "../shaders/bonfire.frag.qsb"

                Image {
                    id: cells
                    visible: false
                    source: "../images/" + viewport.sceneName + "-cells.png"
                    asynchronous: true
                    smooth: false
                }

                Image {
                    id: glyphs
                    visible: false
                    source: "../images/glyphs.png"
                    asynchronous: true
                }
            }
        }

        Image {
            id: bitmap

            // Qt Quick's software renderer can still animate the pre-rendered fallback.
            source: viewport.useBitmap ? "../images/" + viewport.sceneName + ".png" : ""
            asynchronous: true
            opacity: 0.31 + 0.69 * viewport.firelight
            width: viewport.width * viewport.columns
            height: viewport.height * viewport.rows
            x: -(viewport.frame % viewport.columns) * viewport.width
            y: -Math.floor(viewport.frame / viewport.columns) * viewport.height
        }

        Timer {
            running: wallpaper.animated && wallpaper.visible
                && (bitmap.status === Image.Ready || !!(sharpScene.item && sharpScene.item.ready))
            interval: wallpaper.banked ? 75 : 50
            repeat: true
            onTriggered: viewport.tick = (viewport.tick + 1) % (viewport.frameCount * 4)
        }
    }
}
