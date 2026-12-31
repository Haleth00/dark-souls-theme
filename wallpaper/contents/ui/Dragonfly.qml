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
    readonly property int emberLife: 24
    // Hold the particle state still once the approach trail has burned away.
    readonly property int trailTick: tick < liftOffTick ? Math.min(tick, contactTick + emberLife) : tick
    readonly property int newestEmberTick: Math.floor(trailTick / 2) * 2
    readonly property bool perched: tick >= contactTick && tick < liftOffTick
    readonly property bool bodyVisible: tick > 0 && tick < exitTick
    readonly property real charge: ease(landingTick - 3, contactTick, tick)
        * (1 - ease(contactTick, contactTick + 9, tick))
    readonly property vector3d pose: poseAt(tick)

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

    Repeater {
        // Sample past poses instead of running a second animation or particle clock.
        model: dragonfly.emberLife / 2

        Text {
            required property int index

            readonly property int emissionTick: dragonfly.newestEmberTick - index * 2
            readonly property int age: dragonfly.trailTick - emissionTick
            readonly property real life: age / dragonfly.emberLife
            readonly property bool arrivalEmber: emissionTick > 0 && emissionTick < dragonfly.contactTick
            readonly property bool departureEmber: emissionTick >= dragonfly.liftOffTick
                && emissionTick < dragonfly.exitTick
            readonly property vector3d origin: visible ? dragonfly.poseAt(emissionTick) : Qt.vector3d(0, 0, 0)
            readonly property real scatter: Math.sin(emissionTick * 1.61)
            readonly property real heading: origin.z * Math.PI / 180
            readonly property real drawIntoSpark: arrivalEmber && emissionTick >= dragonfly.contactTick - 16
                ? dragonfly.ease(dragonfly.contactTick - 4, dragonfly.contactTick + 8, dragonfly.trailTick) : 0
            readonly property real exitFade: departureEmber
                ? 1 - dragonfly.ease(dragonfly.exitTick - 8, dragonfly.loopTicks - 1, dragonfly.trailTick) : 1
            readonly property real trailX: origin.x - Math.sin(heading) * 0.027
                + life * scatter * 0.031
            readonly property real trailY: origin.y + Math.cos(heading) * 0.033
                - life * (0.017 + 0.022 * Math.abs(scatter))

            visible: (arrivalEmber || departureEmber) && age < dragonfly.emberLife
            x: dragonfly.width * (trailX + (dragonfly.hiltX - trailX) * drawIntoSpark) - width / 2
            y: dragonfly.height * (trailY + (dragonfly.hiltY - trailY) * drawIntoSpark) - height / 2
            text: life > 0.55 ? "." : (scatter > 0.50 ? "*" : scatter < -0.25 ? ":" : "+")
            textFormat: Text.PlainText
            font.family: "monospace"
            font.pixelSize: Math.max(6, Math.round(dragonfly.width / 150))
            color: Qt.rgba(1.0, 0.73 - life * 0.39 + drawIntoSpark * 0.19,
                           0.36 - life * 0.23 + drawIntoSpark * 0.33, 1.0)
            opacity: (0.65 + 0.25 * Math.abs(scatter))
                * dragonfly.ease(-1, 2, age) * (1 - dragonfly.ease(4, dragonfly.emberLife, age))
                * (1 - drawIntoSpark) * exitFade
        }
    }

    Item {
        x: dragonfly.width * dragonfly.pose.x
        y: dragonfly.height * dragonfly.pose.y
        rotation: dragonfly.pose.z
        visible: dragonfly.bodyVisible
        opacity: 0.90 * dragonfly.ease(0, 11, dragonfly.tick)
            * (1 - dragonfly.ease(dragonfly.exitTick - 17, dragonfly.exitTick, dragonfly.tick))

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
            text: dragonfly.bodyVisible ? [
                "o", forewings[foreFrame], "|", hindwings[hindFrame], "|", ":", "|", ":", "."
            ].join("\n") : ""
            textFormat: Text.PlainText
            font.family: "monospace"
            font.pixelSize: Math.max(6, Math.round(dragonfly.width / 175))
            horizontalAlignment: Text.AlignHCenter
            lineHeight: 0.72
            color: Qt.rgba(0.94 + 0.06 * dragonfly.charge, 0.81 + 0.14 * dragonfly.charge,
                           0.58 + 0.27 * dragonfly.charge, 1.0)
        }
    }
}
