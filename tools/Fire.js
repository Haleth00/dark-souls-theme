.pragma library

var columns = 144
var rows = 81
var glyphs = " .,:;'~+*/ox%#@"
var turn = 2 * Math.PI
var palette = [
    "#28150f", "#3b1b10", "#50220f", "#6c2c14", "#843818",
    "#a04a1b", "#bb5d25", "#d37933", "#e79a47", "#f0b462",
    "#f6ca87", "#f8dea9", "#fff1c8"
]
var bankedPalette = [
    "#211017", "#31141a", "#451b1e", "#592420", "#713023",
    "#863c2a", "#a14c2e", "#b56137", "#c47746", "#d18c56",
    "#dfa26c", "#e8b786", "#f0ca9b"
]
var iron = ["#403934", "#665b4f", "#8a7a66", "#baa182", "#dfb77f"]
var coals = [
    [-0.60, 0.03, 0.23, 0.08],
    [-0.43, 0.10, 0.13, 0.105],
    [-0.29, -0.02, 0.22, 0.09],
    [-0.04, 0.08, 0.14, 0.13],
    [0.18, 0.04, 0.19, 0.09],
    [0.37, 0.12, 0.13, 0.13],
    [0.55, 0.00, 0.21, 0.09]
]

function fract(value) {
    return value - Math.floor(value)
}

function clamp(value) {
    return Math.max(0, Math.min(1, value))
}

function random(x, y) {
    return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
}

function noise(x, y, period) {
    var ix = Math.floor(x)
    var iy = ((Math.floor(y) % period) + period) % period
    var nextY = (iy + 1) % period
    var u = fract(x)
    var v = fract(y)
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)

    var top = random(ix, iy) * (1 - u) + random(ix + 1, iy) * u
    var bottom = random(ix, nextY) * (1 - u) + random(ix + 1, nextY) * u
    return top * (1 - v) + bottom * v
}

function coalLight(x, y, grain) {
    var light = 0

    for (var index = 0; index < coals.length; ++index) {
        var coal = coals[index]
        var dx = (x - coal[0]) / coal[2]
        var dy = (y - coal[1]) / coal[3]
        var distance = dx * dx + dy * dy + (grain - 0.5) * 0.21
        var rim = Math.max(0, 1 - Math.abs(distance - 0.76) * 1.95)
        var litSide = 0.46 + 0.30 * clamp(dy + 0.45) + grain * 0.18
        var face = Math.max(0, 1 - distance) * (0.05 + grain * 0.17)
        light = Math.max(light, rim * litSide + face)
    }

    return light
}

function swordLight(x, y, grain) {
    // Coordinates follow the blade's tilt so the hilt and edge stay fixed.
    var across = x - (0.02 + y * 0.20)
    var along = y + across * 0.20
    var edge = Math.abs(across)

    if (along >= 0.10 && along < 0.89 && edge < 0.039)
        return across > 0.013 ? 0.76 : 0.27 + grain * 0.23

    var guardHeight = 0.89 - edge * 0.11
    if (edge < 0.19 && Math.abs(along - guardHeight) < 0.017)
        return 0.55 + grain * 0.27

    if (along >= 0.89 && along < 1.10 && edge < 0.022)
        return 0.35 + (0.5 + 0.5 * Math.sin(along * 205)) * 0.28

    var pommelY = (along - 1.125) * 1.32
    var pommel = Math.sqrt(across * across + pommelY * pommelY)
    return pommel < 0.046 && pommel > 0.025 ? 0.65 : 0
}

function buildGrid() {
    var cells = []

    for (var row = 0; row < rows; ++row) {
        var y = (0.81 - (row + 0.5) / rows) * 1.68

        for (var col = 0; col < columns; ++col) {
            var x = ((col + 0.5) / columns - 0.5) * 2.45
            var grain = random(col, row)
            var ash = 1 - x * x / 0.91 - Math.pow((y + 0.05) / 0.15, 2)
            var hearth = y < 0.25 ? coalLight(x, y, grain) : 0
            var sword = swordLight(x, y, grain)
            var ground = Math.max(ash, 0) * (grain * 0.30 + 0.025)

            if (ground > 0 || hearth > 0 || sword > 0 || (Math.abs(x) < 0.79 && y > 0 && y < 1.18))
                cells.push({ col, row, x, y, grain, ground, hearth, sword })
        }
    }

    return cells
}

var grid = buildGrid()

function flame(x, y, phase) {
    if (y <= 0 || y >= 1.18)
        return 0

    var rising = y * 3.8
    var curl = (noise(8, rising * 0.65 - phase * 4, 4) - 0.5) * (0.24 + y * 0.28)
    var sway = 0.072 * Math.sin(y * 10 - phase * turn) * y
    var spread = 0.44 * Math.exp(-y * 4.4) + 0.105
    var center = (x - y * 0.16 - curl - sway) / spread
    var body = Math.exp(-center * center)
    var turbulent = noise(x * 9.3 - curl, rising - phase * 6, 6) * 0.73
        + noise(x * 21 - curl, rising * 2.3 - phase * 13, 13) * 0.27
    var tongues = clamp((turbulent - 0.18) * 1.63)
    var core = body * tongues * Math.pow(1 - y / 1.18, 0.65)
    var base = Math.exp(-x * x * 5 - Math.pow((y - 0.13) * 7.3, 2))
    var lick = Math.pow(Math.max(0, Math.cos(x * 23 + y * 12 - phase * turn * 2)), 2)
    return clamp(core * 1.64 + base * (0.31 + lick * 0.40))
}

function drawGlow(ctx, width, height, phase) {
    ctx.save()
    ctx.translate(width * 0.50, height * 0.755)
    ctx.scale(1, 0.51)
    var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.365)
    var pulse = 0.12 + Math.sin(phase * turn) * 0.018
    glow.addColorStop(0, "rgba(190,72,16," + pulse + ")")
    glow.addColorStop(0.43, "rgba(121,49,12,0.07)")
    glow.addColorStop(1, "rgba(83,31,9,0)")
    ctx.fillStyle = glow
    ctx.fillRect(-width / 2, -width / 2, width, width)
    ctx.restore()
}

function visitEmbers(phase, banked, draw) {
    var sparks = ".:*+"
    var count = banked ? 28 : 49

    for (var index = 0; index < count; ++index) {
        var seed = random(index, 41)
        var progress = fract(seed + phase)
        var drift = (random(index, 13) - 0.40) * Math.pow(progress, 1.2) * 0.55
        var origin = 0.50 + (random(index, 2) - 0.50) * 0.31
        var x = origin + drift + Math.sin(progress * 9 + index) * 0.025
        var y = 0.79 - progress * (0.44 + random(index, 3) * 0.31)
        var light = (1 - progress) * Math.min(progress * 12, 1)
            * (0.64 + 0.36 * Math.sin(phase * turn * 4 + index))
        draw(x, y, glyphs.indexOf(sparks[index % sparks.length]), 6 + index % 6, clamp(light * 1.15))
    }
}

function colorsFor(banked) {
    return (banked ? bankedPalette : palette).concat(iron)
}

function visitCells(phase, banked, draw) {
    for (var index = 0; index < grid.length; ++index) {
        var cell = grid[index]
        var fire = banked ? flame(cell.x, cell.y * 1.65, phase) * 0.88
                          : flame(cell.x, cell.y, phase)
        var pulse = 0.87 + 0.13 * Math.sin(phase * turn * 2 + cell.grain * 5)
        var heat = clamp(Math.max(cell.ground, cell.hearth * pulse, fire * (0.66 + cell.grain * 0.49)))
        var reflection = clamp(cell.sword * (0.91 + fire * 0.48))

        if (cell.sword > 0) {
            var ironIndex = palette.length + Math.floor(reflection * (iron.length - 1))
            draw(cell.col, cell.row, glyphs.indexOf(reflection > 0.55 ? "/" : ":"), ironIndex)
        } else if (heat > 0.085) {
            var colorIndex = Math.floor(heat * (palette.length - 1))
            var glyphIndex = 1 + Math.floor(Math.pow(heat, 0.75) * (glyphs.length - 2))
            draw(cell.col, cell.row, glyphIndex, colorIndex)
        }
    }
}

function paint(ctx, width, height, phase, banked) {
    ctx.fillStyle = banked ? "#060506" : "#070605"
    ctx.fillRect(0, 0, width, height)
    drawGlow(ctx, width, height, phase)

    var cellWidth = width / columns
    var cellHeight = height / rows
    var colors = colorsFor(banked)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "9.5px monospace"

    visitCells(phase, banked, function (col, row, glyph, color) {
        ctx.fillStyle = colors[color]
        ctx.fillText(glyphs[glyph], (col + 0.5) * cellWidth, (row + 0.5) * cellHeight)
    })
    visitEmbers(phase, banked, function (x, y, glyph, color, opacity) {
        ctx.globalAlpha = opacity
        ctx.fillStyle = colors[color]
        ctx.fillText(glyphs[glyph], x * width, y * height)
    })
    ctx.globalAlpha = 1
}
