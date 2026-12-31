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
        readonly property int loopTicks: frameCount * 4
        readonly property int frame: tick % frameCount
        readonly property int contactTick: 72
        readonly property real sinceContact: (tick - contactTick) / loopTicks
        readonly property real flash: sinceContact < 0 ? 0 : 1 - ease(0, 0.056, sinceContact)
        readonly property real hiltX: 0.566
        readonly property real hiltY: 0.280
        readonly property real firelight: {
            if (sinceContact < 0)
                return 0
            return (0.44 + 0.56 * ease(0, 0.029, sinceContact))
                * (1 - ease(0.255, 0.605, sinceContact))
        }
        property int tick: wallpaper.animated ? 0 : 104

        function ease(start, end, value) {
            const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
            return t * t * (3 - 2 * t)
        }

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
                readonly property real ignitionFlash: viewport.flash
                readonly property vector2d hiltPosition: Qt.vector2d(viewport.hiltX, viewport.hiltY)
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

        Text {
            id: dragonfly

            readonly property real approach: Math.min(viewport.tick / viewport.contactTick, 1)
            readonly property real departure: viewport.ease(0.005, 0.17, viewport.sinceContact)
            readonly property real hover: Math.sin(Math.PI * approach)
            readonly property real flightX: viewport.hiltX - 0.34 * (1 - approach)
                - 0.060 * hover * Math.sin(approach * Math.PI * 1.7) + departure * 0.24
            readonly property real flightY: viewport.hiltY - 0.083 * (1 - approach)
                + hover * (0.031 + 0.023 * Math.sin(approach * Math.PI * 4)) - departure * 0.19
            readonly property var wingFrames: ["\\ | /\n >o< \n /|\\ \n  v  ",
                                                " \\|/ \n--o--\n /|\\ \n  v  "]

            x: viewport.width * flightX - width / 2
            y: viewport.height * flightY - height / 2
            text: visible ? wingFrames[Math.floor(viewport.tick / 2) % wingFrames.length] : ""
            font.family: "monospace"
            font.pixelSize: Math.max(6, viewport.width / 158)
            horizontalAlignment: Text.AlignHCenter
            lineHeight: 0.70
            color: "#efcf95"
            rotation: 30 * (1 - departure) - 50 * departure
            opacity: viewport.ease(0, 0.12, approach) * (1 - departure) * 0.88
            visible: viewport.tick > 0 && viewport.sinceContact < 0.17
        }

        Timer {
            running: wallpaper.animated && wallpaper.visible
                && (bitmap.status === Image.Ready || !!(sharpScene.item && sharpScene.item.ready))
            interval: wallpaper.banked ? 75 : 50
            repeat: true
            onTriggered: viewport.tick = (viewport.tick + 1) % viewport.loopTicks
        }
    }
}
