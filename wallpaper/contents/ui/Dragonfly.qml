import QtQuick

Item {
    id: dragonfly

    required property int tick
    required property int contactTick
    required property int loopTicks
    required property real hiltX
    required property real hiltY

    readonly property int hoverTick: contactTick - 20
    readonly property int landingTick: contactTick - 7
    readonly property int liftOffTick: contactTick + Math.round(loopTicks * 0.52)
    readonly property int exitTick: loopTicks - 5
    readonly property bool perched: tick >= contactTick && tick < liftOffTick
    readonly property vector3d pose: poseAt(tick)

    visible: tick > 0 && tick < exitTick
    opacity: 0.90 * ease(0, 11, tick) * (1 - ease(exitTick - 17, exitTick, tick))

    function ease(start, end, time) {
        const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
        return t * t * (3 - 2 * t)
    }

    function poseAt(time) {
        const hoverX = hiltX - 0.080
        const hoverY = hiltY - 0.052
        if (time < hoverTick) {
            const t = time / hoverTick
            const glide = ease(0, hoverTick, time)
            const arc = Math.sin(Math.PI * t)
            return Qt.vector3d(hoverX - 0.25 * (1 - glide),
                               hoverY - 0.09 * (1 - glide) + 0.036 * arc * Math.sin(5 * t),
                               98 + 25 * arc * Math.sin(7 * t))
        }

        if (time < landingTick) {
            const t = (time - hoverTick) / (landingTick - hoverTick)
            const drift = Math.sin(Math.PI * t)
            return Qt.vector3d(hoverX + 0.008 * drift * Math.sin(t * 8.5),
                               hoverY + 0.008 * drift * Math.cos(t * 7.5),
                               98 + 9 * drift * Math.sin(t * 5))
        }

        if (time < contactTick) {
            const landing = ease(landingTick, contactTick, time)
            return Qt.vector3d(hoverX + 0.080 * landing, hoverY + 0.052 * landing,
                               98 - 32 * landing)
        }

        if (time < liftOffTick)
            return Qt.vector3d(hiltX, hiltY, 66)

        const t = (time - liftOffTick) / (exitTick - liftOffTick)
        const climb = 1 - Math.pow(1 - t, 2)
        return Qt.vector3d(hiltX + 0.32 * Math.pow(t, 1.45),
                           hiltY - 0.21 * climb - 0.018 * Math.sin(Math.PI * t),
                           66 - 49 * Math.sin(Math.PI * t))
    }

    Item {
        x: dragonfly.width * dragonfly.pose.x
        y: dragonfly.height * dragonfly.pose.y
        rotation: dragonfly.pose.z

        Text {
            // Forewings and hindwings change projection independently during
            // flight. The longer hindwing pair stays spread on the hilt.
            readonly property var forewings: [
                " \\=---\\+/---=/ ",
                "   \\--\\+/--/   ",
                "  .---\\+/---.  "
            ]
            readonly property var hindwings: [
                "\\==---\\+/---==/",
                "  \\===\\+/===/  ",
                " \\==--\\+/--==/ "
            ]
            readonly property int foreFrame: dragonfly.perched ? 0 : dragonfly.tick % forewings.length
            readonly property int hindFrame: dragonfly.perched ? 0
                : (dragonfly.tick + Math.floor(dragonfly.tick / 4) + 1) % hindwings.length

            x: -width / 2
            y: -height * 0.31
            text: dragonfly.visible ? [
                "o", forewings[foreFrame], "|", hindwings[hindFrame], "|", ":", "|", ":", "."
            ].join("\n") : ""
            textFormat: Text.PlainText
            font.family: "monospace"
            font.pixelSize: Math.max(6, Math.round(dragonfly.width / 175))
            horizontalAlignment: Text.AlignHCenter
            lineHeight: 0.72
            color: "#efcf95"
        }
    }
}
