import QtQuick
import QtQuick.Window
import "Fire.js" as Fire

Window {
    id: renderer

    readonly property int tiles: 8
    readonly property int glyphWidth: 24
    readonly property int glyphHeight: 30
    property int pass: 0
    property bool capturing: false

    visible: true
    width: Fire.columns * tiles
    height: Fire.rows * tiles + 1

    Canvas {
        id: atlas

        width: renderer.pass === 0 ? Fire.glyphs.length * renderer.glyphWidth : renderer.width
        height: renderer.pass === 0 ? renderer.glyphHeight : renderer.height
        onAvailableChanged: if (available) requestPaint()

        onPaint: {
            if (renderer.capturing)
                return

            const ctx = getContext("2d")
            if (renderer.pass === 0)
                renderer.paintGlyphs(ctx)
            else
                renderer.paintCells(ctx, renderer.pass === 2)
            renderer.capturing = true
            Qt.callLater(renderer.saveAtlas)
        }
    }

    function paintGlyphs(ctx) {
        ctx.fillStyle = "white"
        ctx.font = "32px monospace"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        for (let glyph = 1; glyph < Fire.glyphs.length; ++glyph)
            ctx.fillText(Fire.glyphs[glyph], (glyph + 0.5) * glyphWidth, glyphHeight / 2)
    }

    function paintCells(ctx, banked) {
        // RGB stores the glyph, palette entry and opacity. The final row stores the palette.
        ctx.fillStyle = "#000000"
        ctx.fillRect(0, 0, width, height)

        const frameCount = tiles * tiles
        for (let frame = 0; frame < frameCount; ++frame) {
            const phase = frame / frameCount
            const startX = frame % tiles * Fire.columns
            const startY = Math.floor(frame / tiles) * Fire.rows
            const occupied = new Set()
            const setCell = (col, row, glyph, color, opacity) => {
                ctx.fillStyle = Qt.rgba(glyph / 255, color / 255, opacity, 1)
                ctx.fillRect(startX + col, startY + row, 1, 1)
                occupied.add(row * Fire.columns + col)
            }

            Fire.visitCells(phase, banked, (col, row, glyph, color) => setCell(col, row, glyph, color, 1))
            Fire.visitEmbers(phase, banked, (x, y, glyph, color, opacity) => {
                const col = Math.floor(x * Fire.columns)
                const row = Math.floor(y * Fire.rows)
                if (!occupied.has(row * Fire.columns + col))
                    setCell(col, row, glyph, color, opacity)
            })
        }

        const colors = Fire.colorsFor(banked)
        for (let index = 0; index < colors.length; ++index) {
            ctx.fillStyle = colors[index]
            ctx.fillRect(index, height - 1, 1, 1)
        }
    }

    function saveAtlas() {
        const names = ["glyphs.png", "bonfire-cells.png", "banked-embers-cells.png"]
        atlas.grabToImage(result => {
            if (!result.saveToFile(names[pass])) {
                Qt.exit(1)
            } else if (++pass === names.length) {
                Qt.quit()
            } else {
                capturing = false
                atlas.requestPaint()
            }
        })
    }
}
