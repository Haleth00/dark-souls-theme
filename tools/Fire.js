.pragma library

var columns = 132
var rows = 73
var glyphs = " .,:;~-+*ox%#@"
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
var iron = ["#362c25", "#575048", "#7d6d5b", "#9d8166", "#ca9b69"]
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
        var distance = dx * dx + dy * dy + (grain - 0.5) * 0.31
        var glow = Math.max(0, 1 - Math.abs(distance - 0.88) * 1.15)
        var face = Math.max(0, 1 - distance)
        light = Math.max(light, glow * (0.27 + grain * 0.52) + face * 0.08)
    }

    return light
}

function swordLight(x, y, grain) {
    // Coordinates follow the blade's tilt so the hilt and edge stay fixed.
    var across = x - (0.02 + y * 0.20)
    var along = y + across * 0.20
    var edge = Math.abs(across)

    if (along >= 0.10 && along < 0.89 && edge < 0.035)
        return edge > 0.018 ? 0.67 : 0.26 + grain * 0.26

    var guardHeight = 0.89 - edge * 0.20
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
    var curl = (noise(x * 2.4 + 8, rising * 0.65 - phase * 4, 4) - 0.5) * (0.32 + y * 0.58)
    var sway = 0.12 * Math.sin(y * 10 - phase * turn) * y
    var spread = 0.49 * Math.exp(-y * 4.7) + 0.105
    var center = (x - y * 0.16 - curl - sway) / spread
    var body = Math.exp(-center * center)
    var turbulent = noise(x * 9.3 - curl, rising - phase * 6, 6) * 0.73
        + noise(x * 21 - curl, rising * 2.3 - phase * 13, 13) * 0.27
    var tongues = clamp((turbulent - 0.23) * 1.85)
    var core = body * tongues * Math.pow(1 - y / 1.18, 0.65)
    var base = Math.exp(-x * x * 7 - Math.pow((y - 0.14) * 7.3, 2))
    var lick = Math.pow(Math.max(0, Math.cos(x * 23 + y * 12 - phase * turn * 2)), 2)
    return clamp(core * 1.82 + base * (0.24 + lick * 0.48))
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

function drawEmbers(ctx, width, height, phase, colors, banked) {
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
        ctx.globalAlpha = clamp(light * 1.15)
        ctx.fillStyle = colors[6 + index % 6]
        ctx.fillText(sparks[index % sparks.length], x * width, y * height)
    }

    ctx.globalAlpha = 1
}

function paint(ctx, width, height, phase, banked) {
    ctx.fillStyle = banked ? "#060506" : "#070605"
    ctx.fillRect(0, 0, width, height)
    drawGlow(ctx, width, height, phase)

    var cellWidth = width / columns
    var cellHeight = height / rows
    var colors = banked ? bankedPalette : palette
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "10.5px monospace"

    for (var index = 0; index < grid.length; ++index) {
        var cell = grid[index]
        var fire = banked ? flame(cell.x, cell.y * 1.65, phase) * 0.88
                          : flame(cell.x, cell.y, phase)
        var pulse = 0.87 + 0.13 * Math.sin(phase * turn * 2 + cell.grain * 5)
        var heat = clamp(Math.max(cell.ground, cell.hearth * pulse, fire * (0.66 + cell.grain * 0.49)))
        var reflection = clamp(cell.sword * (0.91 + fire * 0.48))

        if (cell.sword > 0) {
            ctx.fillStyle = iron[Math.floor(reflection * (iron.length - 1))]
            ctx.fillText(reflection > 0.55 ? "+" : ":", (cell.col + 0.5) * cellWidth,
                         (cell.row + 0.5) * cellHeight)
        } else if (heat > 0.085) {
            var colorIndex = Math.floor(heat * (colors.length - 1))
            var glyphIndex = 1 + Math.floor(Math.pow(heat, 0.75) * (glyphs.length - 2))
            ctx.fillStyle = colors[colorIndex]
            ctx.fillText(glyphs[glyphIndex], (cell.col + 0.5) * cellWidth,
                         (cell.row + 0.5) * cellHeight)
        }
    }

    drawEmbers(ctx, width, height, phase, colors, banked)
}
